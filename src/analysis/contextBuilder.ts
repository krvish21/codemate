import * as vscode from 'vscode';
import { getCodeMateConfig } from '../config';
import type { AIContext } from '../types/types';
import { logger } from '../utils/logger';
import { findSymbolWithParent } from './symbolUtils';

const REDACTION_PATTERNS = [
	/(api[_-]?key\s*[:=]\s*["'`]?)[A-Za-z0-9_\-]{8,}/gi,
	/(token\s*[:=]\s*["'`]?)[A-Za-z0-9_\-]{8,}/gi,
	/(password\s*[:=]\s*["'`]?)[^\s"'`]{4,}/gi,
	/(secret\s*[:=]\s*["'`]?)[A-Za-z0-9_\-]{6,}/gi,
	/(-----BEGIN [A-Z ]+-----[\s\S]*?-----END [A-Z ]+-----)/g
];

export async function buildAIContext(
	document: vscode.TextDocument,
	position?: vscode.Position
): Promise<AIContext | null> {
	try {
		if (!document) {
			return null;
		}

		const config = getCodeMateConfig();
		const cursorPosition = resolveCursorPosition(document, position);
		const fullText = document.getText();
		const selectionText = getSelectionText(document);
		const cursorLineText = document.lineAt(
			Math.min(cursorPosition.line, document.lineCount - 1)
		).text;
		const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
			'vscode.executeDocumentSymbolProvider',
			document.uri
		);
		const symbolContext = extractSymbolContext(document, symbols, cursorPosition);
		const rawSnippet = chooseSnippet(fullText, selectionText, symbolContext.codeSnippet, config.scope);
		const codeSnippet = trimAndRedact(rawSnippet, config.maxFileSize);

		return {
			file: getDisplayPath(document),
			symbolName: symbolContext.symbolName,
			symbolType: symbolContext.symbolType,
			codeSnippet,
			cursorLine: redactSecrets(cursorLineText),
			cursorLineNumber: cursorPosition.line,
			totalLines: document.lineCount,
			todos: (fullText.match(/TODO/g) || []).length,
			languageId: document.languageId,
			selectionText: selectionText ? trimAndRedact(selectionText, config.maxFileSize / 2) : undefined,
			symbolStartLine: symbolContext.symbolStartLine,
			symbolEndLine: symbolContext.symbolEndLine,
			changedLineRanges: []
		};
	} catch (error) {
		logger.error('Failed to build AI context', error);
		return null;
	}
}

function resolveCursorPosition(
	document: vscode.TextDocument,
	position?: vscode.Position
): vscode.Position {
	if (position) {
		return position;
	}

	const editor = vscode.window.activeTextEditor;
	return editor?.document.uri.toString() === document.uri.toString()
		? editor.selection.active
		: new vscode.Position(0, 0);
}

function getSelectionText(document: vscode.TextDocument): string | undefined {
	const editor = vscode.window.activeTextEditor;
	if (!editor || editor.document.uri.toString() !== document.uri.toString()) {
		return undefined;
	}

	return editor.selection.isEmpty ? undefined : document.getText(editor.selection);
}

function extractSymbolContext(
	document: vscode.TextDocument,
	symbols: vscode.DocumentSymbol[] | undefined,
	cursorPosition: vscode.Position
) {
	if (!symbols?.length) {
		return emptySymbolContext();
	}

	const result = findSymbolWithParent(symbols, cursorPosition);
	if (!result?.symbol) {
		return emptySymbolContext();
	}

	const { symbol } = result;
	return {
		codeSnippet: document.getText(symbol.range),
		symbolEndLine: symbol.range.end.line,
		symbolName: symbol.name,
		symbolStartLine: symbol.range.start.line,
		symbolType: vscode.SymbolKind[symbol.kind]
	};
}

function emptySymbolContext() {
	return {
		codeSnippet: '',
		symbolEndLine: undefined,
		symbolName: undefined,
		symbolStartLine: undefined,
		symbolType: undefined
	};
}

function chooseSnippet(
	fullText: string,
	selectionText: string | undefined,
	symbolSnippet: string,
	scope: ReturnType<typeof getCodeMateConfig>['scope']
): string {
	if (scope === 'selection' && selectionText) {
		return selectionText;
	}

	if (scope === 'file' || scope === 'changedLines') {
		return fullText;
	}

	return symbolSnippet || selectionText || fullText;
}

function getDisplayPath(document: vscode.TextDocument): string {
	const relativePath = vscode.workspace.asRelativePath(document.uri, false);
	return relativePath || document.fileName || document.uri.toString();
}

function trimAndRedact(code: string, maxLength: number): string {
	const redacted = redactSecrets(code);
	if (redacted.length <= maxLength) {
		return redacted;
	}

	const half = Math.floor(maxLength / 2);
	return `${redacted.slice(0, half)}\n// ... truncated ...\n${redacted.slice(-half)}`;
}

function redactSecrets(value: string): string {
	return REDACTION_PATTERNS.reduce(
		(current, pattern) => current.replace(pattern, '$1[REDACTED]'),
		value
	);
}
