import { createClient } from '@/lib/supabase/server';
import { FileText, CheckCircle, Clock, AlertCircle } from 'lucide-react';

async function getStats(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from('documents')
    .select('status')
    .eq('user_id', userId);

  const docs = data ?? [];
  return {
    total: docs.length,
    completed: docs.filter((d) => d.status === 'completed').length,
    pending: docs.filter((d) => d.status === 'pending' || d.status === 'processing').length,
    failed: docs.filter((d) => d.status === 'failed').length,
  };
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const stats = await getStats(user!.id);

  const cards = [
    { label: 'Total Documents', value: stats.total,     icon: FileText,     color: 'text-brand-600',  bg: 'bg-brand-50' },
    { label: 'Completed',       value: stats.completed, icon: CheckCircle,  color: 'text-green-600',  bg: 'bg-green-50' },
    { label: 'Processing',      value: stats.pending,   icon: Clock,        color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Failed',          value: stats.failed,    icon: AlertCircle,  color: 'text-red-600',    bg: 'bg-red-50' },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back — here&apos;s your activity overview.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className={`inline-flex p-2 rounded-lg ${bg} mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-sm text-gray-500">
          Upload a passport or travel document to begin AI-powered data extraction.
        </p>
        <a
          href="/upload"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition"
        >
          Upload Document →
        </a>
      </div>
    </div>
  );
}
