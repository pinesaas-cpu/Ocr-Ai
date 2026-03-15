import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

export interface JobProgressEvent {
  jobId: string;
  status: 'processing' | 'completed' | 'failed';
  progress?: number;
  data?: unknown;
  error?: string;
}

/**
 * In-process SSE broker.
 * DocumentProcessor emits events via emit(); DocumentController subscribes via
 * subscribe() and streams them to the browser via @Sse().
 *
 * NOTE: This is single-instance in-process. For multi-replica deployments,
 * replace Subject with a Redis Pub/Sub channel.
 */
@Injectable()
export class SseService {
  private readonly subjects = new Map<string, Subject<JobProgressEvent>>();

  /** Get-or-create a Subject for a given jobId */
  private getSubject(jobId: string): Subject<JobProgressEvent> {
    if (!this.subjects.has(jobId)) {
      this.subjects.set(jobId, new Subject<JobProgressEvent>());
    }
    return this.subjects.get(jobId)!;
  }

  /** Subscribe to progress events for a job. Returns an Observable. */
  subscribe(jobId: string): Observable<JobProgressEvent> {
    return this.getSubject(jobId).asObservable();
  }

  /** Emit a progress event for a job. Called by DocumentProcessor. */
  emit(event: JobProgressEvent): void {
    const subject = this.subjects.get(event.jobId);
    if (subject) {
      subject.next(event);
      // Clean up completed/failed subjects after a short delay
      if (event.status === 'completed' || event.status === 'failed') {
        setTimeout(() => {
          subject.complete();
          this.subjects.delete(event.jobId);
        }, 5_000);
      }
    }
  }

  /** Ensure a subject exists when a job is created (before processor runs) */
  register(jobId: string): void {
    this.getSubject(jobId);
  }
}
