import * as vscode from 'vscode';
import type { PersonalityKey } from '../aiPersona/personalities';
import type { AIProviderId } from '../providers/types';

export type CodeMateViewLocation = 'panel' | 'sidebar';
export type CodeMateSeverity = 'high' | 'medium' | 'low';
export type CodeMateCategory =
	| 'security'
	| 'performance'
	| 'maintainability'
	| 'correctness'
	| 'product'
	| 'style'
	| 'robustness'
	| 'testing'
	| 'other';
export type CodeMateScope = 'selection' | 'symbol' | 'file' | 'changedLines';

export interface BuddyInteractionConfig {
	document: vscode.TextDocument;
	personality: PersonalityKey;
	trigger: 'manual' | 'save' | 'rerun';
}

export interface AnalysisItem {
	id: string;
	file: string;
	line?: number;
	lineStart?: number;
	lineEnd?: number;
	severity: CodeMateSeverity;
	category: CodeMateCategory;
	confidence: number;
	task: string;
	explanation: string;
	steps: string[];
	fix?: string;
}

export interface AnalysisRunResult {
	items: AnalysisItem[];
	rawOutput: string;
	provider: AIProviderId;
	model: string;
	timestamp: number;
}

export type SymbolWithParent = {
	symbol: vscode.DocumentSymbol;
	parent: vscode.DocumentSymbol | null;
};

export interface AIContext {
	file: string;
	symbolName?: string;
	symbolType?: string;
	codeSnippet: string;
	cursorLine: string;
	cursorLineNumber: number;
	totalLines: number;
	todos: number;
	languageId: string;
	selectionText?: string;
	symbolStartLine?: number;
	symbolEndLine?: number;
	changedLineRanges: Array<{ start: number; end: number }>;
}
