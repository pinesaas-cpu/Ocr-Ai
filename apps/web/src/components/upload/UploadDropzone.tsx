'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { UploadCloud, File, X, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useDocumentStore } from '@/store/useDocumentStore';
import { useSseProgress } from '@/hooks/useSseProgress';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'application/pdf'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadDropzone() {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { status, progress, currentDocumentId, errorMessage, setUploadStart, setJobStarted, setFailed, reset } =
    useDocumentStore();

  // Wire SSE listener — activates once we have a documentId
  useSseProgress(currentDocumentId);

  const validate = (f: File): string | null => {
    if (!ACCEPTED_TYPES.includes(f.type))
      return `Unsupported file type. Please upload an image or PDF.`;
    if (f.size > MAX_SIZE)
      return `File is too large (${formatBytes(f.size)}). Maximum is 5 MB.`;
    return null;
  };

  const selectFile = useCallback((f: File) => {
    const err = validate(f);
    if (err) { setValidationError(err); return; }
    setValidationError(null);
    setFile(f);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const dropped = e.dataTransfer.files[0];
      if (dropped) selectFile(dropped);
    },
    [selectFile],
  );

  const onFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const picked = e.target.files?.[0];
      if (picked) selectFile(picked);
    },
    [selectFile],
  );

  const handleUpload = async () => {
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setUploadStart(previewUrl);

    // Get Supabase session token to authenticate against the NestJS API
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      setFailed('Not authenticated. Please sign in again.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

    try {
      const res = await fetch(`${apiBase}/documents/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? 'Upload failed');
      }

      const { documentId } = (await res.json()) as { documentId: string };
      setJobStarted(documentId);
      router.push('/upload'); // stay on page to show progress
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  // ── Render: processing state ───────────────────────────────────────────────
  if (status === 'uploading' || status === 'processing') {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-brand-50">
          <UploadCloud className="w-7 h-7 text-brand-600 animate-pulse" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">
            {status === 'uploading' ? 'Uploading…' : 'AI is reading your document…'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {status === 'uploading' ? 'Sending file to server' : 'GPT-4o Vision is extracting passport data'}
          </p>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
          <div
            className="h-full bg-brand-500 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-gray-400">{progress}% complete</p>
      </div>
    );
  }

  // ── Render: failed state ───────────────────────────────────────────────────
  if (status === 'failed') {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-50">
          <AlertCircle className="w-7 h-7 text-red-500" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">Processing failed</p>
          <p className="text-sm text-red-600 mt-1">{errorMessage}</p>
        </div>
        <button
          onClick={reset}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition"
        >
          Try again
        </button>
      </div>
    );
  }

  // ── Render: default dropzone ───────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        onKeyDown={(e) => e.key === 'Enter' && document.getElementById('file-input')?.click()}
        className={cn(
          'relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition',
          dragging
            ? 'border-brand-500 bg-brand-50'
            : 'border-gray-300 bg-white hover:border-brand-400 hover:bg-gray-50',
        )}
      >
        <input
          id="file-input"
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          onChange={onFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <UploadCloud
          className={cn(
            'w-10 h-10 mx-auto mb-3',
            dragging ? 'text-brand-500' : 'text-gray-400',
          )}
        />
        <p className="font-semibold text-gray-700">
          {dragging ? 'Drop the file here' : 'Drag & drop your document'}
        </p>
        <p className="text-sm text-gray-400 mt-1">
          or <span className="text-brand-600 underline">browse</span> to choose a file
        </p>
        <p className="text-xs text-gray-400 mt-3">
          JPG, PNG, WebP, TIFF, PDF — max 5 MB
        </p>
      </div>

      {/* Validation error */}
      {validationError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {validationError}
        </div>
      )}

      {/* Selected file preview */}
      {file && !validationError && (
        <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <File className="w-5 h-5 text-brand-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
              <p className="text-xs text-gray-400">{formatBytes(file.size)}</p>
            </div>
          </div>
          <button
            onClick={() => { setFile(null); setValidationError(null); }}
            className="p-1 text-gray-400 hover:text-gray-700 shrink-0"
            aria-label="Remove file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload button */}
      <button
        disabled={!file || !!validationError}
        onClick={handleUpload}
        className="w-full py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition"
      >
        Extract Data with AI
      </button>
    </div>
  );
}
