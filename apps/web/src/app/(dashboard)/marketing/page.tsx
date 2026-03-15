'use client';

import { useState } from 'react';
import {
  Sparkles,
  Loader2,
  Copy,
  Check,
  ClockIcon,
  Wand2,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { createClient } from '@/lib/supabase/client';

type Tone = 'professional' | 'casual' | 'exciting' | 'informative';
type Platform = 'instagram' | 'facebook' | 'email' | 'whatsapp' | '';

interface GenerateResult {
  id: string;
  content: string;
  promptType: string;
  createdAt: string;
}

const TONES: { value: Tone; label: string; description: string }[] = [
  { value: 'professional', label: 'Professional', description: 'Polished & authoritative' },
  { value: 'casual', label: 'Casual', description: 'Friendly & approachable' },
  { value: 'exciting', label: 'Exciting', description: 'Energetic & urgent' },
  { value: 'informative', label: 'Informative', description: 'Clear & fact-focused' },
];

const PLATFORMS: { value: Platform; label: string; emoji: string }[] = [
  { value: '', label: 'General', emoji: '🌐' },
  { value: 'instagram', label: 'Instagram', emoji: '📸' },
  { value: 'facebook', label: 'Facebook', emoji: '👥' },
  { value: 'email', label: 'Email', emoji: '📧' },
  { value: 'whatsapp', label: 'WhatsApp', emoji: '💬' },
];

const POPULAR_DESTINATIONS = [
  'Bali, Indonesia',
  'Paris, France',
  'Tokyo, Japan',
  'Dubai, UAE',
  'London, UK',
  'New York, USA',
  'Sydney, Australia',
  'Bangkok, Thailand',
];

export default function MarketingPage() {
  const [destination, setDestination] = useState('');
  const [tone, setTone] = useState<Tone>('exciting');
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [extraContext, setExtraContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);

  async function handleGenerate() {
    if (!destination.trim()) {
      setError('Please enter a destination.');
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);

    // Get Supabase session token for the cross-origin NestJS API call
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      setError('Not authenticated. Please sign in again.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'}/marketing/generate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            destination: destination.trim(),
            tone,
            ...(platform ? { platform } : {}),
            ...(extraContext.trim() ? { extraContext: extraContext.trim() } : {}),
          }),
        },
      );

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message ?? `Server error ${res.status}`);
      }

      const data = (await res.json()) as GenerateResult;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result?.content) return;
    await navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-purple-100">
            <Wand2 className="w-5 h-5 text-purple-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">AI Marketing Generator</h1>
        </div>
        <p className="text-gray-500 text-sm ml-14">
          Generate compelling travel marketing posts in seconds using AI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Left: form ── */}
        <div className="space-y-5">
          {/* Destination */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Destination <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setShowDestSuggestions(true);
                }}
                onFocus={() => setShowDestSuggestions(true)}
                onBlur={() => setTimeout(() => setShowDestSuggestions(false), 150)}
                placeholder="e.g. Bali, Indonesia"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white"
              />
              {showDestSuggestions && destination.length === 0 && (
                <div className="absolute z-10 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                  {POPULAR_DESTINATIONS.map((dest) => (
                    <button
                      key={dest}
                      onMouseDown={() => {
                        setDestination(dest);
                        setShowDestSuggestions(false);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-purple-50 transition"
                    >
                      {dest}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Platform */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Platform</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setPlatform(p.value)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition',
                    platform === p.value
                      ? 'border-purple-500 bg-purple-50 text-purple-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-purple-300',
                  )}
                >
                  <span>{p.emoji}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tone */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tone</label>
            <div className="grid grid-cols-2 gap-2">
              {TONES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTone(t.value)}
                  className={cn(
                    'text-left px-3 py-2.5 rounded-xl border transition',
                    tone === t.value
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 bg-white hover:border-purple-300',
                  )}
                >
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      tone === t.value ? 'text-purple-700' : 'text-gray-800',
                    )}
                  >
                    {t.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{t.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Extra context */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Extra context{' '}
              <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="e.g. student visa packages, budget travel, group bookings, honeymoon special..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none bg-white"
              maxLength={500}
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{extraContext.length}/500</p>
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={loading || !destination.trim()}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-purple-600 text-white font-semibold text-sm hover:bg-purple-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Post
              </>
            )}
          </button>
        </div>

        {/* ── Right: result ── */}
        <div className="flex flex-col">
          <div
            className={cn(
              'flex-1 rounded-2xl border-2 border-dashed flex flex-col transition-all',
              result
                ? 'border-purple-200 bg-white'
                : 'border-gray-200 bg-gray-50 items-center justify-center min-h-[320px]',
            )}
          >
            {!result && !loading && (
              <div className="text-center p-8">
                <div className="w-14 h-14 rounded-2xl bg-purple-100 flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-7 h-7 text-purple-400" />
                </div>
                <p className="text-sm font-medium text-gray-500">
                  Your generated post will appear here
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Fill in the form and click &ldquo;Generate Post&rdquo;
                </p>
              </div>
            )}

            {loading && (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[320px] gap-3">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-4 border-purple-100 border-t-purple-500 animate-spin" />
                  <Sparkles className="w-5 h-5 text-purple-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <p className="text-sm text-gray-500 font-medium">AI is writing…</p>
              </div>
            )}

            {result && (
              <div className="p-5 flex flex-col h-full">
                {/* Meta row */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-purple-600 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full">
                    {result.promptType}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <ClockIcon className="w-3 h-3" />
                    {new Date(result.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 bg-gray-50 rounded-xl p-4 text-sm text-gray-800 whitespace-pre-wrap leading-relaxed font-[inherit] overflow-y-auto">
                  {result.content}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:border-purple-300 hover:text-purple-600 transition"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-500" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:border-purple-300 hover:text-purple-600 transition disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
