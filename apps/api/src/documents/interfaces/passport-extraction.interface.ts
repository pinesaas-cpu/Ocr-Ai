/**
 * Mirrors the OpenAI structured output schema defined in requirements.
 * Every nullable field is typed as `string | null`.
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
  /** True if any field is null or unclear */
  requires_human_review: boolean;
}

/** The JSON schema literal passed to OpenAI response_format */
export const PASSPORT_JSON_SCHEMA = {
  name: 'passport_extraction',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      document_type: { type: 'string' },
      document_number: { type: ['string', 'null'] },
      surname: { type: ['string', 'null'] },
      given_names: { type: ['string', 'null'] },
      date_of_birth: { type: ['string', 'null'], description: 'YYYY-MM-DD' },
      date_of_expiry: { type: ['string', 'null'], description: 'YYYY-MM-DD' },
      mrz_code: { type: ['string', 'null'] },
      confidence_score: { type: 'number' },
      requires_human_review: {
        type: 'boolean',
        description: 'True if any field is null or unclear',
      },
    },
    required: [
      'document_type',
      'document_number',
      'surname',
      'given_names',
      'date_of_birth',
      'date_of_expiry',
      'mrz_code',
      'confidence_score',
      'requires_human_review',
    ],
    additionalProperties: false,
  },
} as const;
