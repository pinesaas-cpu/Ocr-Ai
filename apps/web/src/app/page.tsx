import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gradient-to-br from-brand-50 via-white to-purple-50">
      <div className="max-w-2xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-xs font-semibold">
          🚀 Built for Travel &amp; Student Visa Agencies
        </div>

        <h1 className="text-5xl font-extrabold text-gray-900 leading-tight">
          AI Travel <span className="text-brand-600">Growth Toolkit</span>
        </h1>

        <p className="text-lg text-gray-500 max-w-lg mx-auto">
          Automate passport data extraction with AI-powered OCR. Generate marketing content
          instantly. Export to CSV in one click.
        </p>

        <div className="flex items-center justify-center gap-4 pt-4">
          <Link
            href="/register"
            className="px-6 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 active:scale-[0.98] transition shadow-sm"
          >
            Get Started Free
          </Link>
          <Link
            href="/login"
            className="px-6 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:border-brand-400 hover:text-brand-600 transition"
          >
            Sign In
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10">
          <div className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm">
            <div className="text-2xl mb-1">📄</div>
            <h3 className="font-semibold text-gray-900 text-sm">Passport Extraction</h3>
            <p className="text-xs text-gray-500 mt-1">Upload a passport image &amp; get structured data in seconds via GPT‑4o Vision.</p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm">
            <div className="text-2xl mb-1">✨</div>
            <h3 className="font-semibold text-gray-900 text-sm">AI Marketing</h3>
            <p className="text-xs text-gray-500 mt-1">Generate destination posts for Instagram, Facebook, Email &amp; WhatsApp instantly.</p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm">
            <div className="text-2xl mb-1">📊</div>
            <h3 className="font-semibold text-gray-900 text-sm">CSV Export</h3>
            <p className="text-xs text-gray-500 mt-1">Verify extracted data, edit any field, then export a clean CSV with one click.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
