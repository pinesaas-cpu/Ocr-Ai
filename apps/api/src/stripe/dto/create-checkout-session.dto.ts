import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export type PlanId = 'pro' | 'agency';

export class CreateCheckoutSessionDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['pro', 'agency'])
  planId!: PlanId;
}
