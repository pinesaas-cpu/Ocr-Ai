'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useDocumentStore } from '@/store/useDocumentStore';
import type { PassportExtraction } from '@/types/document.types';

interface SseProgressEvent {
  jobId: string;
  status: 'processing' | 'completed' | 'failed';
  progress?: number;
  data?: PassportExtraction;
  error?: string;
}

/**
 * Opens an SSE connection to GET /api/documents/status/:documentId
 * and wires the events directly into useDocumentStore.
 * Cleans up the EventSource on unmount or when documentId changes.
 */
export function useSseProgress(documentId: string | null) {
  const router = useRouter();
  const esRef = useRef<EventSource | null>(null);
  const { setProgress, setExtractionComplete, setFailed } = useDocumentStore();

  useEffect(() => {
    if (!documentId) return;

    // Close any existing connection
    esRef.current?.close();

    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
    const es = new EventSource(`${apiBase}/documents/status/${documentId}`);
    esRef.current = es;

    es.onmessage = (event: MessageEvent<string>) => {
      const payload = JSON.parse(event.data) as SseProgressEvent;

      if (payload.progress !== undefined) {
        setProgress(payload.progress);
      }

      if (payload.status === 'completed' && payload.data) {
        setExtractionComplete(payload.data);
        es.close();
        router.push(`/verify/${documentId}`);
      }

      if (payload.status === 'failed') {
        setFailed(payload.error ?? 'Processing failed. Please try again.');
        es.close();
      }
    };

    es.onerror = () => {
      setFailed('Lost connection to server. Please refresh.');
      es.close();
    };

    return () => {
      es.close();
    };
  }, [documentId, router, setProgress, setExtractionComplete, setFailed]);
}
