import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { PassportExtraction, DocumentStatus } from '@/types/document.types';

interface DocumentState {
  /** BullMQ job id returned by the upload endpoint */
  currentJobId: string | null;
  /** Supabase document row id */
  currentDocumentId: string | null;
  /** Processing pipeline status */
  status: DocumentStatus;
  /** SSE progress 0-100 */
  progress: number;
  /** AI-extracted data — populated when status reaches 'review' */
  extractedData: PassportExtraction | null;
  /** Object URL for the locally selected file (for the image preview pane) */
  previewUrl: string | null;
  /** Error message if status === 'failed' */
  errorMessage: string | null;

  // ── Actions ────────────────────────────────────────────────────────────────
  setUploadStart: (previewUrl: string) => void;
  setJobStarted: (documentId: string, jobId?: string) => void;
  setProgress: (progress: number) => void;
  setExtractionComplete: (data: PassportExtraction) => void;
  setFailed: (message: string) => void;
  /** Patch a single field in extractedData (right-pane form edits) */
  updateField: <K extends keyof PassportExtraction>(key: K, value: PassportExtraction[K]) => void;
  reset: () => void;
}

const initialState = {
  currentJobId: null,
  currentDocumentId: null,
  status: 'idle' as DocumentStatus,
  progress: 0,
  extractedData: null,
  previewUrl: null,
  errorMessage: null,
};

export const useDocumentStore = create<DocumentState>()(
  devtools(
    (set) => ({
      ...initialState,

      setUploadStart: (previewUrl) =>
        set({ status: 'uploading', previewUrl, progress: 0, errorMessage: null }),

      setJobStarted: (documentId, jobId?) =>
        set({ currentDocumentId: documentId, currentJobId: jobId ?? null, status: 'processing' }),

      setProgress: (progress) => set({ progress }),

      setExtractionComplete: (data) =>
        set({ extractedData: data, status: 'review', progress: 100 }),

      setFailed: (message) =>
        set({ status: 'failed', errorMessage: message }),

      updateField: (key, value) =>
        set((state) => ({
          extractedData: state.extractedData
            ? { ...state.extractedData, [key]: value }
            : null,
        })),

      reset: () => {
        set((state) => {
          // Revoke old object URL to avoid memory leaks
          if (state.previewUrl?.startsWith('blob:')) {
            URL.revokeObjectURL(state.previewUrl);
          }
          return initialState;
        });
      },
    }),
    { name: 'document-store' },
  ),
);
