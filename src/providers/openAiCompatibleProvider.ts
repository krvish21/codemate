import { parseAnalysisResponse } from '../services/analysisParser';
import { buildPrompt } from '../services/promptBuilder';
import { postJson } from './http';
import type {
	AIProvider,
	AIProviderId,
	ProviderRequest,
	ProviderResponse
} from './types';

type OpenAIResponse = {
	choices?: Array<{
		message?: {
			content?: string | Array<{ type?: string; text?: string }>;
		};
	}>;
};

export class OpenAICompatibleProvider implements AIProvider {
	constructor(
		readonly id: AIProviderId,
		readonly name: string,
		private readonly defaults: {
			baseUrl: string;
			apiKeyRequired: boolean;
			headers?: Record<string, string>;
		}
	) {}

	validateConfig(config: ProviderRequest['config']['providers'][AIProviderId]): string[] {
		const errors: string[] = [];
		if (!config.model) {
			errors.push(`Set codemate.${this.id}.model`);
		}
		if (!config.baseUrl) {
			errors.push(`Set codemate.${this.id}.baseUrl`);
		}
		if (this.defaults.apiKeyRequired && !config.apiKey) {
			errors.push(`Set codemate.${this.id}.apiKey`);
		}
		return errors;
	}

	async analyze(request: ProviderRequest): Promise<ProviderResponse> {
		const providerConfig = request.config.providers[this.id];
		const prompt = buildPrompt(request.context, request.personality);
		const response = await postJson<OpenAIResponse>(
			`${trimTrailingSlash(providerConfig.baseUrl!)}/chat/completions`,
			{
				signal: request.signal,
				timeoutMs: request.config.timeoutMs,
				headers: {
					...(providerConfig.apiKey
						? { Authorization: `Bearer ${providerConfig.apiKey}` }
						: {}),
					...this.defaults.headers
				},
				body: {
					model: providerConfig.model,
					temperature: 0.2,
					messages: [
						{
							role: 'user',
							content: prompt
						}
					]
				}
			}
		);

		const content = response.choices?.[0]?.message?.content;
		const text = Array.isArray(content)
			? content.map((item) => item.text ?? '').join('\n')
			: content ?? '';

		return {
			items: parseAnalysisResponse(text, request.context.file),
			rawOutput: text
		};
	}
}

function trimTrailingSlash(value: string): string {
	return value.endsWith('/') ? value.slice(0, -1) : value;
}
