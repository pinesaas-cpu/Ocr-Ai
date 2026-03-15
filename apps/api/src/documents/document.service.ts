import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../auth/supabase.service';
import { SseService } from './sse/sse.service';
import { DocumentProcessor } from './document.processor';
import type { DocumentJobData } from './interfaces/job-data.interface';

const STORAGE_BUCKET = 'documents-temp';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/tiff',
  'application/pdf',
];

@Injectable()
export class DocumentService {
  private readonly logger = new Logger(DocumentService.name);

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly sseService: SseService,
    private readonly processor: DocumentProcessor,
  ) {}

  // ---------------------------------------------------------------------------
  // UPLOAD
  // ---------------------------------------------------------------------------
  async uploadDocument(
    file: Express.Multer.File,
    userId: string,
  ): Promise<{ documentId: string }> {
    // Validate file
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type: ${file.mimetype}. Allowed: images and PDF.`,
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(`File exceeds 5 MB limit.`);
    }

    const supabase = this.supabaseService.getClient();

    // ── Credit check ───────────────────────────────────────────────────────
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('credits_used, credits_limit')
      .eq('user_id', userId)
      .single();

    if (
      !subscription ||
      (subscription.credits_used as number) >= (subscription.credits_limit as number)
    ) {
      throw new HttpException(
        {
          statusCode: HttpStatus.PAYMENT_REQUIRED,
          message:
            'Credit limit reached. Please upgrade your plan to continue processing documents.',
          code: 'CREDIT_LIMIT_REACHED',
        },
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    const storagePath = `${userId}/${Date.now()}-${file.originalname}`;

    // 1. Upload to Supabase Storage
    const { error: storageError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (storageError) {
      this.logger.error(`Storage upload failed: ${storageError.message}`);
      throw new BadRequestException(`Storage upload failed: ${storageError.message}`);
    }

    // 2. Get signed URL (valid 60 min — enough for the worker to process it)
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(storagePath, 3600);

    if (signedUrlError || !signedUrlData?.signedUrl) {
      this.logger.error(`Failed to create signed URL: ${signedUrlError?.message}`);
      throw new BadRequestException('Failed to generate file URL.');
    }

    // 3. Create document row in the DB (status: pending)
    const { data: docRow, error: dbError } = await supabase
      .from('documents')
      .insert({
        user_id: userId,
        status: 'pending',
        original_file_url: signedUrlData.signedUrl,
      })
      .select('id')
      .single();

    if (dbError || !docRow) {
      this.logger.error(`DB insert failed: ${dbError?.message}`);
      // Clean up storage on DB failure
      await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
      throw new BadRequestException('Failed to create document record.');
    }

    const documentId: string = docRow.id as string;

    // 4. Register SSE channel BEFORE adding the job (avoid race condition)
    this.sseService.register(documentId);

    // 5. Fire-and-forget: process document asynchronously (no BullMQ)
    const jobData: DocumentJobData = {
      documentId,
      fileUrl: signedUrlData.signedUrl,
      storagePath,
      userId,
      mimeType: file.mimetype,
    };
    void this.processor.processDocument(jobData);

    this.logger.log(`Document ${documentId} processing started (in-process)`);

    // ── Increment credit usage (best-effort, post-queue) ───────────────────
    await supabase
      .from('subscriptions')
      .update({ credits_used: (subscription.credits_used as number) + 1 })
      .eq('user_id', userId);

    return { documentId };
  }

  // ---------------------------------------------------------------------------
  // FIND ONE (for guard checks)
  // ---------------------------------------------------------------------------
  async findOne(documentId: string, userId: string) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('documents')
      .select('id, status, extracted_data, created_at')
      .eq('id', documentId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Document ${documentId} not found.`);
    }
    return data;
  }
}
