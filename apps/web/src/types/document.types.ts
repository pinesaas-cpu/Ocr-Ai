/**
 * Mirrors the OpenAI structured output schema from the backend.
 * Nullable fields indicate uncertain/unreadable content.
 */
export interface PassportExtraction {
  document_type: string;
  document_number: string | null;
  surname: string | null;
  given_names: string | null;
  /** YYYY-MM-DD */
  date_of_birth: string | null;
  /** YYYY-MM-DD */
  date_of_expiry: string | null;
  mrz_code: string | null;
  confidence_score: number;
  requires_human_review: boolean;
}

export type DocumentStatus = 'idle' | 'uploading' | 'processing' | 'review' | 'done' | 'failed';

export const EXTRACTION_FIELD_LABELS: Record<keyof Omit<PassportExtraction, 'confidence_score' | 'requires_human_review'>, string> = {
  document_type: 'Document Type',
  document_number: 'Document Number',
  surname: 'Surname',
  given_names: 'Given Names',
  date_of_birth: 'Date of Birth',
  date_of_expiry: 'Date of Expiry',
  mrz_code: 'MRZ Code',
};
