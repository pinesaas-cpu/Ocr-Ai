'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Upload,
  Megaphone,
  CreditCard,
  Settings,
  LogOut,
  Globe,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { logout } from '@/app/(auth)/actions';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload',    label: 'Upload Document', icon: Upload },
  { href: '/marketing', label: 'AI Marketing',    icon: Megaphone },
  { href: '/pricing',   label: 'Pricing',          icon: CreditCard },
  { href: '/settings',  label: 'Settings',         icon: Settings },
];

interface SidebarProps {
  creditsUsed: number;
  creditsLimit: number;
  agencyName: string;
}

export function Sidebar({ creditsUsed, creditsLimit, agencyName }: SidebarProps) {
  const pathname = usePathname();
  const pct = creditsLimit > 0 ? Math.min((creditsUsed / creditsLimit) * 100, 100) : 0;
  const isNearLimit = pct >= 80;

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-brand-900 text-white shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-brand-500">
          <Globe className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold leading-tight truncate">AI Travel Toolkit</p>
          <p className="text-xs text-brand-300 truncate">{agencyName}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition',
                active
                  ? 'bg-brand-600 text-white'
                  : 'text-brand-200 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Credit Usage */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="bg-white/5 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-brand-300 font-medium">Credits used</span>
            <span className={cn('font-semibold', isNearLimit ? 'text-orange-400' : 'text-white')}>
              {creditsUsed} / {creditsLimit}
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                pct >= 100
                  ? 'bg-red-500'
                  : pct >= 80
                    ? 'bg-orange-400'
                    : 'bg-brand-400',
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          {isNearLimit && (
            <p className="text-[11px] text-orange-300">
              Running low —{' '}
              <Link href="/settings" className="underline">
                upgrade plan
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Logout */}
      <div className="px-3 pb-4">
        <form action={logout}>
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-brand-300 hover:bg-white/10 hover:text-white transition"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
