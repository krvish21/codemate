import * as vscode from 'vscode';
import { createFallbackAnalysisResult, invokeAI } from '../analysis/analyser';
import { getCodeMateConfig } from '../config';
import { diagnosticsService } from '../services/diagnostics';
import type { BuddyInteractionConfig } from '../types/types';
import { logger } from '../utils/logger';
import { updateStatusBar } from './buddyUI';
import { CodeBuddyViewProvider } from './buddyView';

const activeRequests = new Map<string, AbortController>();

export async function triggerBuddyInteraction(
	config: BuddyInteractionConfig,
	viewProvider: CodeBuddyViewProvider
) {
	const requestKey = config.document.uri.toString();
	activeRequests.get(requestKey)?.abort();

	const controller = new AbortController();
	activeRequests.set(requestKey, controller);

	try {
		updateStatusBar(`$(sync~spin) CodeMate: ${config.personality}`);
		viewProvider.updateLoading(config.personality);

		const result = await invokeAI(
			config.document,
			config.personality,
			controller.signal
		);

		if (controller.signal.aborted) {
			return;
		}

		diagnosticsService.update(config.document, result);
		viewProvider.update(result, config.personality);
		updateStatusBar(`$(check) CodeMate: ${config.personality}`);
	} catch (error) {
		if (controller.signal.aborted) {
			return;
		}

		logger.error('Buddy interaction failed', error);
		const currentConfig = getCodeMateConfig();
		const fallback = createFallbackAnalysisResult(
			currentConfig.provider,
			currentConfig.providers[currentConfig.provider].model,
			'Failed to analyze',
			['Retry', 'Check CodeMate logs'],
			vscode.workspace.asRelativePath(config.document.uri)
		);
		diagnosticsService.update(config.document, fallback);
		viewProvider.update(fallback, config.personality);
		updateStatusBar('$(error) CodeMate');
	} finally {
		if (activeRequests.get(requestKey) === controller) {
			activeRequests.delete(requestKey);
		}
	}
}
