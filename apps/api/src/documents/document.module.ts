import { Module } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentService } from './document.service';
import { DocumentProcessor } from './document.processor';
import { SseService } from './sse/sse.service';

@Module({
  controllers: [DocumentController],
  providers: [DocumentService, DocumentProcessor, SseService],
  exports: [DocumentService, SseService],
})
export class DocumentModule {}
