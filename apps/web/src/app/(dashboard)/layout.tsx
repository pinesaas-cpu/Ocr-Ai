import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Sidebar } from '@/components/layout/Sidebar';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Fetch subscription data for credit bar
  const { data: sub } = await supabase
    .from('subscriptions')
    .select('credits_used, credits_limit, tier')
    .eq('user_id', user.id)
    .single();

  const { data: profile } = await supabase
    .from('users')
    .select('agency_name')
    .eq('id', user.id)
    .single();

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar
        creditsUsed={sub?.credits_used ?? 0}
        creditsLimit={sub?.credits_limit ?? 10}
        agencyName={profile?.agency_name || user.email || 'My Agency'}
      />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
