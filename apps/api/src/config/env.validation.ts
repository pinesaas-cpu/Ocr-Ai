import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  // Server
  PORT: Joi.number().default(3001),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),

  // Supabase
  SUPABASE_URL: Joi.string().uri().required(),
  SUPABASE_SERVICE_ROLE_KEY: Joi.string().required(),
  SUPABASE_ANON_KEY: Joi.string().required(),

  // GitHub Models (free GPT-4o via github.com/marketplace/models)
  GITHUB_TOKEN: Joi.string().required(),

  // Redis / Upstash (TCP no longer required — BullMQ removed)
  REDIS_URL: Joi.string().optional().default(''),
  UPSTASH_REDIS_REST_URL: Joi.string().uri().optional().default(''),
  UPSTASH_REDIS_REST_TOKEN: Joi.string().optional().default(''),

  // Stripe
  STRIPE_SECRET_KEY: Joi.string().optional().default(''),
  STRIPE_WEBHOOK_SECRET: Joi.string().optional().default(''),
  STRIPE_PRICE_PRO: Joi.string().optional().default(''),
  STRIPE_PRICE_AGENCY: Joi.string().optional().default(''),
  STRIPE_SUCCESS_URL: Joi.string().uri().optional(),
  STRIPE_CANCEL_URL: Joi.string().uri().optional(),
});
