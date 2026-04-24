import * as vscode from 'vscode';
import { getCodeMateConfig, isSeverityVisible } from '../config';
import { getProvider } from '../providers/registry';
import type { PersonalityKey } from '../aiPersona/personalities';
import type { AnalysisItem, AnalysisRunResult } from '../types/types';
import { logger } from '../utils/logger';
import { buildAIContext } from './contextBuilder';

export async function invokeAI(
	document: vscode.TextDocument,
	personality: PersonalityKey,
	signal?: AbortSignal
): Promise<AnalysisRunResult> {
	const config = getCodeMateConfig();

	if (!document) {
		return createFallbackAnalysisResult(
			config.provider,
			config.providers[config.provider].model,
			'No document available for analysis',
			['Open a file in the editor', 'Retry operation'],
			'unknown'
		);
	}

	try {
		const context = await buildAIContext(document);
		if (!context) {
			return createFallbackAnalysisResult(
				config.provider,
				config.providers[config.provider].model,
				'Unable to build editor context',
				['Make sure the file is open and readable', 'Retry operation'],
				vscode.workspace.asRelativePath(document.uri)
			);
		}

		const provider = getProvider(config.provider);
		const providerConfig = config.providers[config.provider];
		const validationErrors = provider.validateConfig(providerConfig);

		if (validationErrors.length > 0) {
			return createFallbackAnalysisResult(
				config.provider,
				providerConfig.model,
				`${provider.name} is not configured`,
				validationErrors,
				context.file
			);
		}

		const response = await provider.analyze({
			config,
			context,
			personality,
			signal
		});

		const items = response.items.filter((item) =>
			isSeverityVisible(item.severity, config.severityThreshold)
		);

		return {
			items,
			rawOutput: response.rawOutput,
			provider: config.provider,
			model: providerConfig.model,
			timestamp: Date.now()
		};
	} catch (error) {
		if (signal?.aborted) {
			throw error;
		}

		logger.error('AI request failed', error);
		const message =
			error instanceof Error ? error.message : 'Unknown AI request error';
		return createFallbackAnalysisResult(
			config.provider,
			config.providers[config.provider].model,
			'AI request failed',
			[message, 'Check CodeMate logs for details'],
			vscode.workspace.asRelativePath(document.uri)
		);
	}
}

export function createFallbackAnalysis(
	task = 'Unable to analyze code',
	steps = ['Check configuration', 'Retry operation'],
	file = 'unknown'
): AnalysisItem[] {
	return [
		{
			id: `fallback:${task}`,
			file,
			severity: 'medium',
			category: 'robustness',
			confidence: 1,
			task,
			explanation: task,
			steps,
			line: 1,
			lineStart: 1,
			lineEnd: 1
		}
	];
}

export function createFallbackAnalysisResult(
	provider: AnalysisRunResult['provider'],
	model: string,
	task = 'Unable to analyze code',
	steps = ['Check configuration', 'Retry operation'],
	file = 'unknown'
): AnalysisRunResult {
	return {
		items: createFallbackAnalysis(task, steps, file),
		rawOutput: JSON.stringify({ findings: [] }),
		provider,
		model,
		timestamp: Date.now()
	};
}
