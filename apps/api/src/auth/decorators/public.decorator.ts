import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Decorate a controller or route handler with @Public() to bypass the global
 * JwtAuthGuard. Use for routes like /health, /stripe/webhook, etc.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
