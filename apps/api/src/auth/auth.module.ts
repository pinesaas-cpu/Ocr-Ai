import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { SupabaseService } from './supabase.service';

/**
 * AuthModule is marked @Global so SupabaseService is available across the
 * entire application without re-importing. The APP_GUARD provider registers
 * JwtAuthGuard as the global guard — every route is protected by default.
 * Use @Public() to opt out.
 */
@Global()
@Module({
  providers: [
    SupabaseService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
  exports: [SupabaseService],
})
export class AuthModule {}
