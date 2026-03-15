'use client';

import { useState } from 'react';
import { Check, Zap, Building2, Sparkles, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

interface Plan {
  id: string;
  name: string;
  price: number;
  period: string;
  description: string;
  credits: number;
  features: string[];
  planId: 'pro' | 'agency' | '';
  icon: React.ElementType;
  highlight: boolean;
  badge?: string;
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    period: 'forever',
    description: 'Perfect for trying out the platform.',
    credits: 10,
    features: [
      '10 passport extractions / month',
      'AI marketing generator',
      'CSV export',
      'Email support',
    ],
    planId: '',
    icon: Sparkles,
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 29,
    period: 'month',
    description: 'For growing travel agencies.',
    credits: 100,
    features: [
      '100 passport extractions / month',
      'AI marketing generator',
      'CSV export',
      'Priority email support',
      'Bulk upload (coming soon)',
    ],
    planId: 'pro',
    icon: Zap,
    highlight: true,
    badge: 'Most Popular',
  },
  {
    id: 'agency',
    name: 'Agency',
    price: 79,
    period: 'month',
    description: 'For high-volume agencies.',
    credits: 500,
    features: [
      '500 passport extractions / month',
      'AI marketing generator',
      'CSV export',
      'Dedicated support',
      'Bulk upload (coming soon)',
      'White-label export (coming soon)',
    ],
    planId: 'agency',
    icon: Building2,
    highlight: false,
  },
];

export default function PricingPage() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function handleUpgrade(plan: Plan) {
    if (!plan.planId) return;
    setError('');
    setLoadingPlan(plan.id);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/stripe/checkout`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ planId: plan.planId }),
        },
      );

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message ?? `Server error ${res.status}`);
      }

      const { url } = (await res.json()) as { url: string };
      if (url) window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Simple, Transparent Pricing</h1>
        <p className="text-gray-500 text-base max-w-xl mx-auto">
          Choose the plan that fits your agency. All plans include AI passport extraction and
          marketing tools.
        </p>
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-center">
          {error}
        </div>
      )}

      {/* Plans grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const Icon = plan.icon;
          const isLoading = loadingPlan === plan.id;

          return (
            <div
              key={plan.id}
              className={cn(
                'relative flex flex-col rounded-2xl border p-6 transition-shadow',
                plan.highlight
                  ? 'border-brand-500 shadow-xl shadow-brand-100 bg-white'
                  : 'border-gray-200 bg-white hover:shadow-md',
              )}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-brand-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                    {plan.badge}
                  </span>
                </div>
              )}

              {/* Icon + name */}
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={cn(
                    'p-2 rounded-xl',
                    plan.highlight ? 'bg-brand-100' : 'bg-gray-100',
                  )}
                >
                  <Icon
                    className={cn(
                      'w-5 h-5',
                      plan.highlight ? 'text-brand-600' : 'text-gray-600',
                    )}
                  />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{plan.name}</h2>
                  <p className="text-xs text-gray-400">{plan.description}</p>
                </div>
              </div>

              {/* Price */}
              <div className="mb-5">
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-extrabold text-gray-900">${plan.price}</span>
                  {plan.price > 0 && (
                    <span className="text-gray-400 text-sm mb-1.5">/ {plan.period}</span>
                  )}
                  {plan.price === 0 && (
                    <span className="text-gray-400 text-sm mb-1.5">forever</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  <span className="font-semibold text-gray-800">{plan.credits}</span> extractions /
                  month
                </p>
              </div>

              {/* Feature list */}
              <ul className="space-y-2.5 mb-6 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check
                      className={cn(
                        'w-4 h-4 shrink-0 mt-0.5',
                        plan.highlight ? 'text-brand-500' : 'text-green-500',
                      )}
                    />
                    <span className="text-sm text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              {plan.price === 0 ? (
                <button
                  disabled
                  className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-400 text-sm font-semibold cursor-default"
                >
                  Current free plan
                </button>
              ) : (
                <button
                  onClick={() => void handleUpgrade(plan)}
                  disabled={isLoading}
                  className={cn(
                    'w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed',
                    plan.highlight
                      ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
                      : 'bg-gray-900 text-white hover:bg-gray-700',
                  )}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Redirecting…
                    </>
                  ) : (
                    `Upgrade to ${plan.name}`
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer note */}
      <p className="text-center text-xs text-gray-400 mt-8">
        All payments are processed securely by Stripe. Cancel anytime. No hidden fees.
      </p>
    </div>
  );
}
