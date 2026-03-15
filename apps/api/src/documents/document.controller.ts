import {
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Sse,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { map } from 'rxjs/operators';
import type { User } from '@supabase/supabase-js';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { DocumentService } from './document.service';
import { SseService } from './sse/sse.service';

@Controller('documents')
export class DocumentController {
  constructor(
    private readonly documentService: DocumentService,
    private readonly sseService: SseService,
  ) {}

  /**
   * POST /api/documents/upload
   * Accepts a multipart/form-data file (field name: "file").
   * Returns { documentId, jobId }.
   */
  @Post('upload')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(), // keep file in memory — passed straight to Supabase
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: User,
  ) {
    return this.documentService.uploadDocument(file, user.id);
  }

  /**
   * GET /api/documents/status/:id
   * Server-Sent Events (SSE) stream — browser subscribes and receives
   * real-time progress updates from the in-process document processor.
   * Marked @Public because EventSource cannot send Authorization headers.
   */
  @Public()
  @Sse('status/:id')
  @Header('Cache-Control', 'no-cache')
  @Header('X-Accel-Buffering', 'no')
  streamStatus(@Param('id') documentId: string) {
    return this.sseService.subscribe(documentId).pipe(
      map((event) => ({ data: event })),
    );
  }
}
