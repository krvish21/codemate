import * as crypto from 'crypto';
import * as vscode from 'vscode';

export type WebviewMessage =
	| { command: 'jumpToLine'; line: number }
	| { command: 'close' }
	| { command: 'rerunAnalysis' };

export function createNonce(): string {
	return crypto.randomBytes(16).toString('base64');
}

export function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

export function getWebviewCsp(webview: vscode.Webview, nonce: string): string {
	return [
		"default-src 'none'",
		`img-src ${webview.cspSource} data:`,
		`style-src 'nonce-${nonce}'`,
		`script-src 'nonce-${nonce}'`
	].join('; ');
}

export function parseWebviewMessage(message: unknown): WebviewMessage | undefined {
	if (!message || typeof message !== 'object') {
		return undefined;
	}

	const candidate = message as Record<string, unknown>;
	if (candidate.command === 'close') {
		return { command: 'close' };
	}

	if (candidate.command === 'rerunAnalysis') {
		return { command: 'rerunAnalysis' };
	}

	if (
		candidate.command === 'jumpToLine' &&
		typeof candidate.line === 'number' &&
		Number.isInteger(candidate.line) &&
		candidate.line > 0
	) {
		return { command: 'jumpToLine', line: candidate.line };
	}

	return undefined;
}
