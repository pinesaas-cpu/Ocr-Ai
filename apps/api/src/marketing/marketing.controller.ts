import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { User } from '@supabase/supabase-js';
import { GenerateMarketingDto } from './dto/generate-marketing.dto';
import { MarketingService } from './marketing.service';

@Controller('marketing')
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Post('generate')
  @HttpCode(HttpStatus.OK)
  async generate(
    @CurrentUser() user: User,
    @Body() dto: GenerateMarketingDto,
  ) {
    return this.marketingService.generate(user.id, dto);
  }

  @Get('history')
  async history(@CurrentUser() user: User) {
    return this.marketingService.getHistory(user.id);
  }
}
