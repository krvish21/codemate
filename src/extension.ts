import * as vscode from 'vscode';
import { PERSONALITIES, type PersonalityKey } from './aiPersona/personalities';
import { getCodeMateConfig, isCodeMateConfigChange } from './config';
import { createStatusBar, updateStatusBar } from './buddy/buddyUI';
import { triggerBuddyInteraction } from './buddy/buddyController';
import {
	CODEMATE_SIDEBAR_VIEW_ID,
	CodeBuddyViewProvider
} from './buddy/buddyView';
import { getProvider, getProviderIds } from './providers/registry';
import type { AIProviderId } from './providers/types';
import { invokeAI } from './analysis/analyser';
import { AnalysisScheduler } from './services/analysisScheduler';
import { CodeMateCodeActionProvider } from './services/codeActionProvider';
import { diagnosticsService } from './services/diagnostics';
import { secretStore } from './services/secretStore';
import { logger } from './utils/logger';

export let viewProvider: CodeBuddyViewProvider;

let currentPersonality: PersonalityKey = 'pragmatic';
const scheduler = new AnalysisScheduler();

export async function activate(context: vscode.ExtensionContext) {
	logger.initialize(context);
	secretStore.initialize(context);
	await secretStore.hydrate(getProviderIds());
	diagnosticsService.initialize(context);

	const config = getCodeMateConfig();
	currentPersonality = config.defaultPersonality;

	createStatusBar(context, currentPersonality);
	viewProvider = new CodeBuddyViewProvider(context, config.viewLocation);

	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(CODEMATE_SIDEBAR_VIEW_ID, viewProvider),
		vscode.languages.registerCodeActionsProvider(
			{ scheme: 'file' },
			new CodeMateCodeActionProvider(),
			{
				providedCodeActionKinds: CodeMateCodeActionProvider.providedCodeActionKinds
			}
		)
	);

	const personalities = Object.keys(PERSONALITIES) as PersonalityKey[];
	let personalityIndex = personalities.indexOf(currentPersonality);

	const showBuddyCommand = vscode.commands.registerCommand('codemate.showBuddy', () => {
		viewProvider.show();
	});

	const clickCommand = vscode.commands.registerCommand('codemate.buddyClick', () => {
		personalityIndex = (personalityIndex + 1) % personalities.length;
		currentPersonality = personalities[personalityIndex];
		updateStatusBar(`$(pulse) CodeMate: ${currentPersonality}`);
		viewProvider.updateHeader(currentPersonality);
	});

	const analyzeCommand = vscode.commands.registerCommand('codemate.analyze', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			void vscode.window.showWarningMessage('No active editor found');
			return;
		}

		viewProvider.show();
		await triggerBuddyInteraction(
			{ document: editor.document, personality: currentPersonality, trigger: 'manual' },
			viewProvider
		);
	});

	const setProviderCommand = vscode.commands.registerCommand('codemate.setProvider', async () => {
		const picked = await vscode.window.showQuickPick(
			getProviderIds().map((providerId) => ({
				label: providerId,
				description: getProvider(providerId).name
			})),
			{ title: 'Choose CodeMate provider' }
		);
		if (!picked) {
			return;
		}

		await vscode.workspace
			.getConfiguration('codemate')
			.update('provider', picked.label, vscode.ConfigurationTarget.Global);
	});

	const setApiKeyCommand = vscode.commands.registerCommand('codemate.setApiKey', async () => {
		const providerId = await pickProvider();
		if (!providerId) {
			return;
		}

		const value = await vscode.window.showInputBox({
			title: `Set ${providerId} API key`,
			password: true,
			ignoreFocusOut: true
		});
		if (!value) {
			return;
		}

		await secretStore.setApiKey(providerId, value);
		void vscode.window.showInformationMessage(`Stored ${providerId} API key securely.`);
	});

	const testProviderCommand = vscode.commands.registerCommand('codemate.testProvider', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			void vscode.window.showWarningMessage('Open a file before testing provider');
			return;
		}

		const result = await invokeAI(editor.document, currentPersonality);
		if (result.items.length > 0) {
			void vscode.window.showInformationMessage(
				`CodeMate ${result.provider} OK (${result.model})`
			);
		}
	});

	const copyFixCommand = vscode.commands.registerCommand('codemate.copyFix', async (text?: string) => {
		if (!text) {
			return;
		}
		await vscode.env.clipboard.writeText(text);
		void vscode.window.showInformationMessage('Suggested fix copied.');
	});

	const saveListener = vscode.workspace.onDidSaveTextDocument((document) => {
		const nextConfig = getCodeMateConfig();
		if (!nextConfig.autoAnalyze) {
			return;
		}

		scheduler.schedule(document, nextConfig.debounceDelay, () => {
			void triggerBuddyInteraction(
				{ document, personality: currentPersonality, trigger: 'save' },
				viewProvider
			);
		});
	});

	const closeListener = vscode.workspace.onDidCloseTextDocument((document) => {
		diagnosticsService.clear(document.uri);
	});

	const configListener = vscode.workspace.onDidChangeConfiguration((event) => {
		if (!isCodeMateConfigChange(event)) {
			return;
		}

		const nextConfig = getCodeMateConfig();
		currentPersonality = nextConfig.defaultPersonality;
		personalityIndex = personalities.indexOf(currentPersonality);
		updateStatusBar(`$(pulse) CodeMate: ${currentPersonality}`);
		viewProvider.updateHeader(currentPersonality);
		viewProvider.updateViewLocation(nextConfig.viewLocation);
	});

	context.subscriptions.push(
		showBuddyCommand,
		clickCommand,
		analyzeCommand,
		setProviderCommand,
		setApiKeyCommand,
		testProviderCommand,
		copyFixCommand,
		saveListener,
		closeListener,
		configListener
	);

	logger.info('CodeMate activated', {
		personality: currentPersonality,
		viewLocation: config.viewLocation,
		provider: config.provider
	});
}

export function deactivate() {
	logger.info('CodeMate deactivated');
}

async function pickProvider(): Promise<AIProviderId | undefined> {
	const picked = await vscode.window.showQuickPick(getProviderIds(), {
		title: 'Choose provider'
	});
	return picked as AIProviderId | undefined;
}
