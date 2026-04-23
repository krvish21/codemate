import * as vscode from 'vscode';
import { createStatusBar, updateStatusBar } from './buddy/buddyUI';
import { triggerBuddyInteraction } from './buddy/buddyController';
import { CodeBuddyViewProvider } from './buddy/buddyView';
import { PERSONALITIES } from './aiPersona/personalities';

export let viewProvider: CodeBuddyViewProvider;
let currentPersonality: keyof typeof PERSONALITIES = 'pragmatic';

export function activate(context: vscode.ExtensionContext) {
	createStatusBar(context, currentPersonality);

	viewProvider = new CodeBuddyViewProvider(context);

	const personalities = Object.keys(PERSONALITIES) as (keyof typeof PERSONALITIES)[];
	let index = personalities.indexOf(currentPersonality);

	// ✅ ONLY SWITCH PERSPECTIVE (no AI call)
	const clickCommand = vscode.commands.registerCommand('codemate.buddyClick', () => {
		try {
			index = (index + 1) % personalities.length;
			currentPersonality = personalities[index];

			updateStatusBar(`$(pulse) CodeMate: ${currentPersonality}`);
			viewProvider.updateHeader(currentPersonality);

		} catch (err) {
			console.error('[CodeMate] click error', err);
		}
	});

	const saveListener = vscode.workspace.onDidSaveTextDocument((document) => {
		try {
			if (!document) return;

			triggerBuddyInteraction(
				{ save: true, document, personality: currentPersonality },
				viewProvider
			);
		} catch (err) {
			console.error('[CodeMate] save error', err);
		}
	});

	context.subscriptions.push(clickCommand, saveListener);
}

export function deactivate() { }