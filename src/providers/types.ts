import type { PersonalityKey } from '../aiPersona/personalities';
import type { CodeMateConfig, ProviderConfig } from '../config';
import type { AIContext, AnalysisRunResult } from '../types/types';

export type AIProviderId =
	| 'gemini'
	| 'openai'
	| 'anthropic'
	| 'openrouter'
	| 'ollama';

export interface ProviderRequest {
	config: CodeMateConfig;
	context: AIContext;
	personality: PersonalityKey;
	signal?: AbortSignal;
}

export interface ProviderResponse {
	items: AnalysisRunResult['items'];
	rawOutput: string;
}

export interface AIProvider {
	readonly id: AIProviderId;
	readonly name: string;
	analyze(request: ProviderRequest): Promise<ProviderResponse>;
	validateConfig(config: ProviderConfig): string[];
}
