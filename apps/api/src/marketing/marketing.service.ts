import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { SupabaseService } from '../auth/supabase.service';
import { GenerateMarketingDto, MarketingPlatform, MarketingTone } from './dto/generate-marketing.dto';

export interface MarketingResult {
  id: string;
  content: string;
  promptType: string;
  createdAt: string;
}

const PLATFORM_HINTS: Record<MarketingPlatform, string> = {
  [MarketingPlatform.Instagram]:
    'Write for Instagram: use emojis, 3-5 relevant hashtags at the end, max 220 words.',
  [MarketingPlatform.Facebook]:
    'Write for Facebook: conversational, can be slightly longer (up to 300 words), no hashtag overuse.',
  [MarketingPlatform.Email]:
    'Write an email marketing snippet with a subject line on the first line (prefixed "Subject: "), then the body. Max 250 words.',
  [MarketingPlatform.WhatsApp]:
    'Write for WhatsApp broadcast: short, punchy, personal, max 100 words. Use *bold* for key phrases.',
};

const TONE_HINTS: Record<MarketingTone, string> = {
  [MarketingTone.Professional]: 'Use a polished, authoritative, and professional tone.',
  [MarketingTone.Casual]: 'Use a friendly, conversational, and approachable tone.',
  [MarketingTone.Exciting]: 'Use an energetic, enthusiastic tone full of excitement and urgency.',
  [MarketingTone.Informative]: 'Use a clear, fact-focused, and educational tone.',
};

@Injectable()
export class MarketingService {
  private readonly logger = new Logger(MarketingService.name);
  private readonly openai: OpenAI;

  constructor(
    private readonly config: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {
    this.openai = new OpenAI({
      baseURL: 'https://models.inference.ai.azure.com',
      apiKey: this.config.get<string>('github.token'),
    });
  }

  async generate(
    userId: string,
    dto: GenerateMarketingDto,
  ): Promise<MarketingResult> {
    const { destination, tone, platform, extraContext } = dto;

    const platformHint = platform
      ? PLATFORM_HINTS[platform]
      : 'Write a general marketing post suitable for social media, max 200 words.';

    const toneHint = TONE_HINTS[tone];

    const systemPrompt = `You are an expert travel marketing copywriter for a travel and student visa agency.
Your task is to write compelling marketing content that attracts potential travellers.
${toneHint}
${platformHint}
Always focus on the destination's unique appeal, and include a clear call-to-action.
Return ONLY the marketing content — no explanations, no meta-commentary.`;

    const userPrompt = [
      `Destination: ${destination}`,
      extraContext ? `Additional context: ${extraContext}` : null,
      `Generate a marketing post for this destination using the style and format specified.`,
    ]
      .filter(Boolean)
      .join('\n');

    const promptType = `${destination} | ${tone}${platform ? ` | ${platform}` : ''}`;

    this.logger.log(`Generating marketing content for: ${promptType}`);

    let content: string;

    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 500,
        temperature: 0.8,
      });

      content = completion.choices[0]?.message?.content?.trim() ?? '';
      if (!content) throw new Error('Empty response from model');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`OpenAI call failed: ${msg}`);
      throw new InternalServerErrorException(`AI generation failed: ${msg}`);
    }

    // Persist to marketing_logs
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('marketing_logs')
      .insert({
        user_id: userId,
        prompt_type: promptType,
        generated_content: content,
      })
      .select('id, created_at')
      .single();

    if (error) {
      this.logger.warn(`Failed to save marketing log: ${error.message}`);
      // Non-fatal — still return the content
      return {
        id: crypto.randomUUID(),
        content,
        promptType,
        createdAt: new Date().toISOString(),
      };
    }

    return {
      id: data.id as string,
      content,
      promptType,
      createdAt: data.created_at as string,
    };
  }

  async getHistory(userId: string): Promise<MarketingResult[]> {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from('marketing_logs')
      .select('id, prompt_type, generated_content, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id as string,
      content: row.generated_content as string,
      promptType: row.prompt_type as string,
      createdAt: row.created_at as string,
    }));
  }
}
