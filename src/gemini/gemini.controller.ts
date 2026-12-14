import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { OptimizePromptDto } from './dto/optimize-prompt.dto.js';
import { GeminiService } from './gemini.service.js';

@Controller('gemini')
export class GeminiController {
  constructor(private readonly geminiService: GeminiService) {}

  @Post('optimize')
  @HttpCode(HttpStatus.OK)
  async optimizePrompt(@Body() dto: OptimizePromptDto) {
    return this.geminiService.optimizePrompt(dto);
  }
}
