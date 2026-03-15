'use client';

import { AlertTriangle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useDocumentStore } from '@/store/useDocumentStore';
import { EXTRACTION_FIELD_LABELS } from '@/types/document.types';
import type { PassportExtraction } from '@/types/document.types';

type EditableField = keyof Omit<PassportExtraction, 'confidence_score' | 'requires_human_review'>;

const EDITABLE_FIELDS = Object.keys(EXTRACTION_FIELD_LABELS) as EditableField[];

export function ExtractionForm() {
  const { extractedData, updateField } = useDocumentStore();

  if (!extractedData) return null;

  const { requires_human_review, confidence_score } = extractedData;

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Review warning banner */}
      {requires_human_review ? (
        <div className="flex items-start gap-3 p-4 mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Human review required</p>
            <p className="text-xs mt-0.5">
              One or more fields could not be read with confidence. Fields highlighted in red need
              your attention.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-green-50 border border-green-200 text-green-700">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <p className="text-sm font-medium">All fields extracted successfully</p>
        </div>
      )}

      {/* Confidence score */}
      <div className="mb-5 px-1">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>AI Confidence</span>
          <span className="font-medium text-gray-800">
            {Math.round(confidence_score * 100)}%
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full',
              confidence_score >= 0.85
                ? 'bg-green-500'
                : confidence_score >= 0.6
                  ? 'bg-yellow-400'
                  : 'bg-red-500',
            )}
            style={{ width: `${confidence_score * 100}%` }}
          />
        </div>
      </div>

      {/* Fields */}
      <div className="space-y-4 flex-1">
        {EDITABLE_FIELDS.map((field) => {
          const value = extractedData[field] as string | null;
          const isNull = value === null;
          const isMrz = field === 'mrz_code';

          return (
            <div key={field}>
              <label
                htmlFor={field}
                className={cn(
                  'block text-xs font-semibold uppercase tracking-wide mb-1.5',
                  isNull ? 'text-red-500' : 'text-gray-500',
                )}
              >
                {EXTRACTION_FIELD_LABELS[field]}
                {isNull && (
                  <span className="ml-1.5 normal-case text-red-400 font-normal">(not detected)</span>
                )}
              </label>
              {isMrz ? (
                <textarea
                  id={field}
                  rows={2}
                  value={value ?? ''}
                  placeholder="Not detected"
                  onChange={(e) => updateField(field, e.target.value || null)}
                  className={cn(
                    'w-full px-3 py-2.5 rounded-lg border text-sm font-mono resize-none focus:outline-none focus:ring-2 transition',
                    isNull
                      ? 'border-red-300 bg-red-50 text-red-700 placeholder-red-300 focus:ring-red-400'
                      : 'border-gray-300 bg-white text-gray-900 focus:ring-brand-400',
                  )}
                />
              ) : (
                <input
                  id={field}
                  type={field.includes('date') ? 'date' : 'text'}
                  value={value ?? ''}
                  placeholder={isNull ? 'Not detected — enter manually' : ''}
                  onChange={(e) => updateField(field, e.target.value || null)}
                  className={cn(
                    'w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 transition',
                    isNull
                      ? 'border-red-300 bg-red-50 text-red-700 placeholder-red-300 focus:ring-red-400'
                      : 'border-gray-300 bg-white text-gray-900 focus:ring-brand-400',
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
