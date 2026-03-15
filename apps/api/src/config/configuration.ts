export default () => ({
  port: parseInt(process.env.PORT ?? '3001', 10),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',

  supabase: {
    url: process.env.SUPABASE_URL!,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    anonKey: process.env.SUPABASE_ANON_KEY!,
  },

  github: {
    token: process.env.GITHUB_TOKEN!,
  },

  redis: {
    url: process.env.REDIS_URL!,
    upstashRestUrl: process.env.UPSTASH_REDIS_REST_URL!,
    upstashRestToken: process.env.UPSTASH_REDIS_REST_TOKEN!,
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY!,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
    pricePro: process.env.STRIPE_PRICE_PRO ?? '',
    priceAgency: process.env.STRIPE_PRICE_AGENCY ?? '',
    successUrl: process.env.STRIPE_SUCCESS_URL ?? 'http://localhost:3000/dashboard?upgraded=1',
    cancelUrl: process.env.STRIPE_CANCEL_URL ?? 'http://localhost:3000/pricing',
  },
});
