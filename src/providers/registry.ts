import { AnthropicProvider } from './anthropicProvider';
import { GeminiProvider } from './geminiProvider';
import { OpenAICompatibleProvider } from './openAiCompatibleProvider';
import type { AIProvider, AIProviderId } from './types';

const providers: Record<AIProviderId, AIProvider> = {
	gemini: new GeminiProvider(),
	openai: new OpenAICompatibleProvider('openai', 'OpenAI', {
		apiKeyRequired: true,
		baseUrl: 'https://api.openai.com/v1'
	}),
	anthropic: new AnthropicProvider(),
	openrouter: new OpenAICompatibleProvider('openrouter', 'OpenRouter', {
		apiKeyRequired: true,
		baseUrl: 'https://openrouter.ai/api/v1'
	}),
	ollama: new OpenAICompatibleProvider('ollama', 'Ollama', {
		apiKeyRequired: false,
		baseUrl: 'http://localhost:11434/v1'
	})
};

export function getProvider(id: AIProviderId): AIProvider {
	return providers[id];
}

export function getProviderIds(): AIProviderId[] {
	return Object.keys(providers) as AIProviderId[];
}
