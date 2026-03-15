import { UploadDropzone } from '@/components/upload/UploadDropzone';

export default function UploadPage() {
  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Upload Document</h1>
        <p className="text-gray-500 text-sm mt-1">
          Upload a passport or travel document. Our AI will extract all data in seconds.
        </p>
      </div>
      <UploadDropzone />
    </div>
  );
}
