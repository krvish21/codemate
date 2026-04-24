import { GoogleGenAI } from '@google/genai';
import { parseAnalysisResponse } from '../services/analysisParser';
import { buildPrompt } from '../services/promptBuilder';
import type { AIProvider, ProviderRequest, ProviderResponse } from './types';

export class GeminiProvider implements AIProvider {
	readonly id = 'gemini' as const;
	readonly name = 'Gemini';

	validateConfig(config: ProviderRequest['config']['providers']['gemini']): string[] {
		const errors: string[] = [];
		if (!config.apiKey) {
			errors.push('Set codemate.gemini.apiKey or GEMINI_API_KEY / GOOGLE_API_KEY');
		}
		if (!config.model) {
			errors.push('Set codemate.gemini.model');
		}
		return errors;
	}

	async analyze(request: ProviderRequest): Promise<ProviderResponse> {
		const providerConfig = request.config.providers.gemini;
		const ai = new GoogleGenAI({ apiKey: providerConfig.apiKey! });
		const prompt = buildPrompt(request.context, request.personality);
		const result = await ai.models.generateContent({
			model: providerConfig.model,
			contents: prompt
		});

		const rawOutput = result.text ?? '';
		return {
			items: rawOutput ? parseAnalysisResponse(rawOutput, request.context.file) : [],
			rawOutput
		};
	}
}
