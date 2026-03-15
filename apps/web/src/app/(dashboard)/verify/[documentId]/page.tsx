'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Download, ArrowLeft, Loader2 } from 'lucide-react';
import Papa from 'papaparse';
import { ImageViewer } from '@/components/verification/ImageViewer';
import { ExtractionForm } from '@/components/verification/ExtractionForm';
import { useDocumentStore } from '@/store/useDocumentStore';
import type { PassportExtraction } from '@/types/document.types';
import { EXTRACTION_FIELD_LABELS } from '@/types/document.types';

interface VerifyPageProps {
  params: { documentId: string };
}

export default function VerifyPage({ params }: VerifyPageProps) {
  const router = useRouter();
  const { extractedData, previewUrl, status, currentDocumentId, reset } = useDocumentStore();

  // Redirect to upload if store doesn't match this document
  useEffect(() => {
    if (
      status !== 'done' &&
      status !== 'processing' &&
      currentDocumentId !== params.documentId
    ) {
      router.replace('/upload');
    }
  }, [status, currentDocumentId, params.documentId, router]);

  function exportCsv() {
    if (!extractedData) return;

    type EditableField = keyof Omit<PassportExtraction, 'confidence_score' | 'requires_human_review'>;
    const fields = Object.keys(EXTRACTION_FIELD_LABELS) as EditableField[];

    const row: Record<string, string> = {};
    fields.forEach((f) => {
      row[EXTRACTION_FIELD_LABELS[f]] = extractedData[f] as string ?? '';
    });
    row['Confidence Score'] = String(Math.round(extractedData.confidence_score * 100)) + '%';
    row['Requires Human Review'] = extractedData.requires_human_review ? 'Yes' : 'No';

    const csv = Papa.unparse([row]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `passport_${params.documentId}_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleApproveAndExport() {
    exportCsv();
  }

  function handleBack() {
    reset();
    router.push('/upload');
  }

  if ((status === 'processing' || status === 'uploading') || !extractedData) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-500">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
        <p className="text-lg font-medium">Extracting passport data…</p>
        <p className="text-sm">This usually takes 10–20 seconds</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-200 bg-white shrink-0">
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to upload
        </button>
        <h1 className="text-base font-semibold text-gray-900">Verify Extracted Data</h1>
        <div className="text-xs text-gray-400 hidden sm:block">
          Document #{params.documentId.slice(0, 8)}…
        </div>
      </div>

      {/* Split view */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left — Image viewer */}
        <div className="w-1/2 border-r border-gray-200 flex flex-col overflow-hidden">
          {previewUrl ? (
            <ImageViewer src={previewUrl} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <p className="text-sm">No preview available</p>
            </div>
          )}
        </div>

        {/* Right — Extraction form */}
        <div className="w-1/2 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6">
            <ExtractionForm />
          </div>
        </div>
      </div>

      {/* Sticky footer */}
      <div className="shrink-0 border-t border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            Review all fields before approving. Red fields require manual entry.
          </p>
          <button
            onClick={handleApproveAndExport}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 active:scale-[0.98] transition shadow-sm"
          >
            <Download className="w-4 h-4" />
            Approve &amp; Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
