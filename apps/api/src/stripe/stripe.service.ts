import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { SupabaseService } from '../auth/supabase.service';

// Credit limits
const TIER_LIMITS: Record<string, number> = {
  free: 10,
  pro: 100,
  agency: 500,
};

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);
  private readonly stripe: Stripe;

  constructor(
    private readonly config: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {
    const secretKey = this.config.get<string>('stripe.secretKey') ?? '';
    this.stripe = new Stripe(secretKey, { apiVersion: '2024-06-20' });
  }

  // ─── Checkout ─────────────────────────────────────────────────────────────

  async createCheckoutSession(userId: string, userEmail: string, planId: string) {
    const supabase = this.supabaseService.getClient();

    // Map plan name to Stripe price ID (server-side only)
    const priceMap: Record<string, string> = {
      pro: this.config.get<string>('stripe.pricePro') ?? '',
      agency: this.config.get<string>('stripe.priceAgency') ?? '',
    };
    const priceId = priceMap[planId];
    if (!priceId) {
      throw new BadRequestException(`Unknown plan: ${planId}. Configure STRIPE_PRICE_${planId.toUpperCase()} in .env.`);
    }
    const { data: userRow } = await supabase
      .from('users')
      .select('stripe_customer_id')
      .eq('id', userId)
      .single();

    const existingCustomerId = userRow?.stripe_customer_id as string | null;

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: this.config.get<string>('stripe.successUrl'),
      cancel_url: this.config.get<string>('stripe.cancelUrl'),
      metadata: { userId },
      subscription_data: { metadata: { userId } },
    };

    if (existingCustomerId) {
      sessionParams.customer = existingCustomerId;
    } else {
      sessionParams.customer_email = userEmail;
    }

    try {
      const session = await this.stripe.checkout.sessions.create(sessionParams);
      return { url: session.url };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Stripe checkout session error: ${msg}`);
      throw new InternalServerErrorException(`Stripe error: ${msg}`);
    }
  }

  // ─── Webhook ──────────────────────────────────────────────────────────────

  constructEvent(rawBody: Buffer, signature: string): Stripe.Event {
    const secret = this.config.get<string>('stripe.webhookSecret') ?? '';
    if (!secret) {
      throw new BadRequestException('Stripe webhook secret not configured.');
    }
    try {
      return this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new BadRequestException(`Webhook signature verification failed: ${msg}`);
    }
  }

  async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    const supabase = this.supabaseService.getClient();

    switch (event.type) {
      // ── Subscription created / renewed ──────────────────────────────────
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        if (!userId) break;

        const customerId = session.customer as string;

        // Save stripe_customer_id on the user row
        await supabase
          .from('users')
          .update({ stripe_customer_id: customerId })
          .eq('id', userId);

        // Get subscription details to determine tier
        if (session.subscription) {
          const sub = await this.stripe.subscriptions.retrieve(
            session.subscription as string,
          );
          await this.upsertSubscription(userId, sub);
        }
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        const userId = await this.getUserIdByCustomer(customerId);
        if (!userId) break;

        // Renew: reset credits_used and extend period
        const subscriptionId =
          typeof invoice.subscription === 'string'
            ? invoice.subscription
            : invoice.subscription?.id;

        if (subscriptionId) {
          const sub = await this.stripe.subscriptions.retrieve(subscriptionId);
          await this.upsertSubscription(userId, sub, true /* resetCredits */);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const userId =
          (sub.metadata?.userId as string | undefined) ??
          (await this.getUserIdByCustomer(sub.customer as string));
        if (!userId) break;
        await this.upsertSubscription(userId, sub);
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const userId =
          (sub.metadata?.userId as string | undefined) ??
          (await this.getUserIdByCustomer(sub.customer as string));
        if (!userId) break;

        // Downgrade to free
        await supabase
          .from('subscriptions')
          .update({
            tier: 'free',
            status: 'cancelled',
            credits_limit: TIER_LIMITS['free'],
            current_period_end: null,
          })
          .eq('user_id', userId);
        break;
      }

      default:
        this.logger.log(`Unhandled Stripe event: ${event.type}`);
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async upsertSubscription(
    userId: string,
    sub: Stripe.Subscription,
    resetCredits = false,
  ) {
    const supabase = this.supabaseService.getClient();

    // Determine tier from price metadata or nickname
    const priceId = sub.items.data[0]?.price?.id ?? '';
    const tier = this.resolveTier(priceId);
    const creditsLimit = TIER_LIMITS[tier] ?? TIER_LIMITS['free'];

    const payload: Record<string, unknown> = {
      tier,
      status: sub.status,
      credits_limit: creditsLimit,
      current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
    };

    if (resetCredits) {
      payload.credits_used = 0;
    }

    const { error } = await supabase
      .from('subscriptions')
      .update(payload)
      .eq('user_id', userId);

    if (error) {
      this.logger.warn(`Failed to update subscription for ${userId}: ${error.message}`);
    }
  }

  private resolveTier(priceId: string): string {
    const pricePro = this.config.get<string>('stripe.pricePro');
    const priceAgency = this.config.get<string>('stripe.priceAgency');
    if (priceId === priceAgency) return 'agency';
    if (priceId === pricePro) return 'pro';
    return 'free';
  }

  private async getUserIdByCustomer(customerId: string): Promise<string | null> {
    const { data } = await this.supabaseService
      .getClient()
      .from('users')
      .select('id')
      .eq('stripe_customer_id', customerId)
      .single();
    return (data?.id as string) ?? null;
  }
}
