import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export enum MarketingTone {
  Professional = 'professional',
  Casual = 'casual',
  Exciting = 'exciting',
  Informative = 'informative',
}

export enum MarketingPlatform {
  Instagram = 'instagram',
  Facebook = 'facebook',
  Email = 'email',
  WhatsApp = 'whatsapp',
}

export class GenerateMarketingDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  destination!: string;

  @IsEnum(MarketingTone)
  tone!: MarketingTone;

  @IsEnum(MarketingPlatform)
  @IsOptional()
  platform?: MarketingPlatform;

  /** Optional extra context, e.g. "student visa, group travel, budget friendly" */
  @IsString()
  @IsOptional()
  @MaxLength(500)
  extraContext?: string;
}
