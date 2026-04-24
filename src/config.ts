import * as vscode from 'vscode';
import { PERSONALITIES, type PersonalityKey } from './aiPersona/personalities';
import { secretStore } from './services/secretStore';
import type { AIProviderId } from './providers/types';
import type { CodeMateScope, CodeMateSeverity, CodeMateViewLocation } from './types/types';

const CONFIG_NAMESPACE = 'codemate';
const DEFAULT_PERSONALITY: PersonalityKey = 'pragmatic';
const DEFAULT_DEBOUNCE_DELAY = 500;
const MAX_DEBOUNCE_DELAY = 10_000;
const DEFAULT_VIEW_LOCATION: CodeMateViewLocation = 'sidebar';
const DEFAULT_PROVIDER: AIProviderId = 'gemini';
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_FILE_SIZE = 200_000;
const DEFAULT_SCOPE: CodeMateScope = 'symbol';
const DEFAULT_SEVERITY_THRESHOLD: CodeMateSeverity = 'low';

const PROVIDER_DEFAULTS: Record<
	AIProviderId,
	{ apiKeyEnv?: string[]; baseUrl?: string; model: string }
> = {
	gemini: {
		apiKeyEnv: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
		model: 'gemini-2.5-flash'
	},
	openai: {
		apiKeyEnv: ['OPENAI_API_KEY'],
		baseUrl: 'https://api.openai.com/v1',
		model: 'gpt-4.1-mini'
	},
	anthropic: {
		apiKeyEnv: ['ANTHROPIC_API_KEY'],
		baseUrl: 'https://api.anthropic.com/v1',
		model: 'claude-3-5-sonnet-latest'
	},
	openrouter: {
		apiKeyEnv: ['OPENROUTER_API_KEY'],
		baseUrl: 'https://openrouter.ai/api/v1',
		model: 'openai/gpt-4.1-mini'
	},
	ollama: {
		baseUrl: 'http://localhost:11434/v1',
		model: 'llama3.1'
	}
};

export interface ProviderConfig {
	apiKey?: string;
	baseUrl?: string;
	model: string;
}

export interface CodeMateConfig {
	autoAnalyze: boolean;
	debounceDelay: number;
	defaultPersonality: PersonalityKey;
	maxFileSize: number;
	provider: AIProviderId;
	providers: Record<AIProviderId, ProviderConfig>;
	scope: CodeMateScope;
	severityThreshold: CodeMateSeverity;
	timeoutMs: number;
	viewLocation: CodeMateViewLocation;
}

export function getCodeMateConfig(): CodeMateConfig {
	const config = vscode.workspace.getConfiguration(CONFIG_NAMESPACE);

	return {
		autoAnalyze: config.get<boolean>('autoAnalyze', true),
		debounceDelay: clampNumber(
			config.get<number>('debounceDelay', DEFAULT_DEBOUNCE_DELAY),
			0,
			MAX_DEBOUNCE_DELAY,
			DEFAULT_DEBOUNCE_DELAY
		),
		defaultPersonality: toPersonalityKey(
			config.get<string>('defaultPersonality')
		),
		maxFileSize: clampNumber(
			config.get<number>('maxFileSize', DEFAULT_MAX_FILE_SIZE),
			1_000,
			5_000_000,
			DEFAULT_MAX_FILE_SIZE
		),
		provider: toProviderId(config.get<string>('provider')),
		providers: {
			gemini: getProviderConfig(config, 'gemini'),
			openai: getProviderConfig(config, 'openai'),
			anthropic: getProviderConfig(config, 'anthropic'),
			openrouter: getProviderConfig(config, 'openrouter'),
			ollama: getProviderConfig(config, 'ollama')
		},
		scope: toScope(config.get<string>('scope')),
		severityThreshold: toSeverity(config.get<string>('severityThreshold')),
		timeoutMs: clampNumber(
			config.get<number>('timeoutMs', DEFAULT_TIMEOUT_MS),
			1_000,
			180_000,
			DEFAULT_TIMEOUT_MS
		),
		viewLocation: toViewLocation(config.get<string>('viewLocation'))
	};
}

export function isCodeMateConfigChange(
	event: vscode.ConfigurationChangeEvent
): boolean {
	return event.affectsConfiguration(CONFIG_NAMESPACE);
}

export function isSeverityVisible(
	severity: CodeMateSeverity,
	threshold: CodeMateSeverity
): boolean {
	const order: CodeMateSeverity[] = ['low', 'medium', 'high'];
	return order.indexOf(severity) >= order.indexOf(threshold);
}

function getProviderConfig(
	config: vscode.WorkspaceConfiguration,
	providerId: AIProviderId
): ProviderConfig {
	const defaults = PROVIDER_DEFAULTS[providerId];
	const apiKey = getConfiguredApiKey(config, providerId, defaults.apiKeyEnv);
	const baseUrl = config.get<string>(`${providerId}.baseUrl`)?.trim();
	const model =
		config.get<string>(`${providerId}.model`)?.trim() ||
		(providerId === 'gemini' ? config.get<string>('model')?.trim() : undefined);

	return {
		apiKey,
		baseUrl: baseUrl || defaults.baseUrl,
		model: model || defaults.model
	};
}

function getConfiguredApiKey(
	config: vscode.WorkspaceConfiguration,
	providerId: AIProviderId,
	envNames?: string[]
): string | undefined {
	const candidates = [
		secretStore.getApiKey(providerId),
		...(envNames ?? []).map((envName) => process.env[envName]),
		providerId === 'gemini' ? config.get<string>('apiKey') : undefined,
		config.get<string>(`${providerId}.apiKey`)
	];

	for (const candidate of candidates) {
		const trimmed = candidate?.trim();
		if (trimmed) {
			return trimmed;
		}
	}

	return undefined;
}

function clampNumber(
	value: number | undefined,
	min: number,
	max: number,
	fallback: number
): number {
	if (typeof value !== 'number' || Number.isNaN(value)) {
		return fallback;
	}

	return Math.min(Math.max(min, value), max);
}

function toPersonalityKey(value: string | undefined): PersonalityKey {
	return value && value in PERSONALITIES
		? (value as PersonalityKey)
		: DEFAULT_PERSONALITY;
}

function toProviderId(value: string | undefined): AIProviderId {
	return value && value in PROVIDER_DEFAULTS
		? (value as AIProviderId)
		: DEFAULT_PROVIDER;
}

function toScope(value: string | undefined): CodeMateScope {
	return value === 'selection' || value === 'file' || value === 'changedLines'
		? value
		: DEFAULT_SCOPE;
}

function toSeverity(value: string | undefined): CodeMateSeverity {
	return value === 'high' || value === 'medium' ? value : DEFAULT_SEVERITY_THRESHOLD;
}

function toViewLocation(value: string | undefined): CodeMateViewLocation {
	return value === 'panel' ? 'panel' : DEFAULT_VIEW_LOCATION;
}
