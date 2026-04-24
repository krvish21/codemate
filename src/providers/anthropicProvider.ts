import { parseAnalysisResponse } from '../services/analysisParser';
import { buildPrompt } from '../services/promptBuilder';
import { postJson } from './http';
import type { AIProvider, ProviderRequest, ProviderResponse } from './types';

type AnthropicResponse = {
	content?: Array<{ type?: string; text?: string }>;
};

export class AnthropicProvider implements AIProvider {
	readonly id = 'anthropic' as const;
	readonly name = 'Anthropic';

	validateConfig(
		config: ProviderRequest['config']['providers']['anthropic']
	): string[] {
		const errors: string[] = [];
		if (!config.apiKey) {
			errors.push('Set codemate.anthropic.apiKey');
		}
		if (!config.model) {
			errors.push('Set codemate.anthropic.model');
		}
		if (!config.baseUrl) {
			errors.push('Set codemate.anthropic.baseUrl');
		}
		return errors;
	}

	async analyze(request: ProviderRequest): Promise<ProviderResponse> {
		const providerConfig = request.config.providers.anthropic;
		const prompt = buildPrompt(request.context, request.personality);
		const response = await postJson<AnthropicResponse>(
			`${trimTrailingSlash(providerConfig.baseUrl!)}/messages`,
			{
				signal: request.signal,
				timeoutMs: request.config.timeoutMs,
				headers: {
					'x-api-key': providerConfig.apiKey!,
					'anthropic-version': '2023-06-01'
				},
				body: {
					model: providerConfig.model,
					max_tokens: 800,
					messages: [
						{
							role: 'user',
							content: prompt
						}
					]
				}
			}
		);

		const text = response.content
			?.filter((item) => item.type === 'text' && item.text)
			.map((item) => item.text)
			.join('\n');

		return {
			items: parseAnalysisResponse(text ?? '', request.context.file),
			rawOutput: text ?? ''
		};
	}
}

function trimTrailingSlash(value: string): string {
	return value.endsWith('/') ? value.slice(0, -1) : value;
}
