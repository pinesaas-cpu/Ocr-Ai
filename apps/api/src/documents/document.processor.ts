import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { SupabaseService } from '../auth/supabase.service';
import { SseService } from './sse/sse.service';
import type { DocumentJobData } from './interfaces/job-data.interface';
import {
  PASSPORT_JSON_SCHEMA,
  type PassportExtraction,
} from './interfaces/passport-extraction.interface';

const STORAGE_BUCKET = 'documents-temp';

/**
 * Processes document extraction in-process (async, non-blocking).
 * Replaces the previous BullMQ WorkerHost so we don't need a TCP Redis connection.
 */
@Injectable()
export class DocumentProcessor {
  private readonly logger = new Logger(DocumentProcessor.name);
  private readonly openai: OpenAI;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly sseService: SseService,
    private readonly config: ConfigService,
  ) {
    this.openai = new OpenAI({
      baseURL: 'https://models.inference.ai.azure.com',
      apiKey: this.config.get<string>('github.token'),
    });
  }

  /**
   * Fire-and-forget: called from DocumentService after upload.
   * Runs asynchronously — the caller does NOT await.
   */
  async processDocument(data: DocumentJobData): Promise<void> {
    const { documentId, fileUrl, storagePath, mimeType } = data;
    const supabase = this.supabaseService.getClient();

    try {
      // Step 1 — Mark document as processing
      await supabase
        .from('documents')
        .update({ status: 'processing' })
        .eq('id', documentId);

      this.sseService.emit({ jobId: documentId, status: 'processing', progress: 10 });

      // Step 2 — Download file buffer from the signed URL
      this.logger.log(`[${documentId}] Downloading file…`);
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      const dataUrl = `data:${mimeType};base64,${base64}`;

      this.sseService.emit({ jobId: documentId, status: 'processing', progress: 30 });

      // Step 3 — Call OpenAI GPT-4o Vision with strict structured output
      this.logger.log(`[${documentId}] Sending to OpenAI (GitHub Models)…`);
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract all passport / travel document data from this image. Return ONLY the structured JSON. For any field you cannot read clearly, return null and set requires_human_review to true.',
              },
              {
                type: 'image_url',
                image_url: { url: dataUrl, detail: 'high' },
              },
            ],
          },
        ],
        response_format: {
          type: 'json_schema',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          json_schema: PASSPORT_JSON_SCHEMA as any,
        },
        max_tokens: 1000,
      });

      this.sseService.emit({ jobId: documentId, status: 'processing', progress: 70 });

      const rawContent = completion.choices[0]?.message?.content;
      if (!rawContent) throw new Error('OpenAI returned empty content');

      const extractedData: PassportExtraction = JSON.parse(rawContent) as PassportExtraction;

      // Step 4 — Persist extracted data to DB
      this.logger.log(`[${documentId}] Saving extraction result…`);
      await supabase
        .from('documents')
        .update({
          status: 'completed',
          extracted_data: extractedData,
        })
        .eq('id', documentId);

      this.sseService.emit({ jobId: documentId, status: 'processing', progress: 90 });

      // Step 5 — Ephemeral storage rule: delete the file from Supabase Storage
      this.logger.log(`[${documentId}] Deleting temp file from storage…`);
      const { error: deleteError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([storagePath]);

      if (deleteError) {
        this.logger.warn(`[${documentId}] Storage delete warning: ${deleteError.message}`);
      }

      // Step 6 — Signal completion via SSE
      this.sseService.emit({
        jobId: documentId,
        status: 'completed',
        progress: 100,
        data: extractedData,
      });

      this.logger.log(`[${documentId}] Processing complete ✓`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`[${documentId}] Processing failed: ${message}`);

      // Mark document as failed in DB (best-effort)
      try {
        await supabase
          .from('documents')
          .update({ status: 'failed' })
          .eq('id', documentId);
      } catch {
        // ignore — we're already in an error handler
      }

      this.sseService.emit({
        jobId: documentId,
        status: 'failed',
        error: message,
      });
    }
  }
}
