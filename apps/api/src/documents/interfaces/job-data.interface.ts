/**
 * Shape of the data stored in each BullMQ job payload.
 */
export interface DocumentJobData {
  documentId: string;
  fileUrl: string;
  storagePath: string;
  userId: string;
  mimeType: string;
}
