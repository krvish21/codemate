import * as vscode from 'vscode';
import { PERSONALITIES } from '../aiPersona/personalities';

export interface BuddyInteractionConfig {
    save: boolean;
    document: vscode.TextDocument;
    personality: keyof typeof PERSONALITIES
}

export interface BuddyResponse {
    message: string;
}

export type SymbolWithParent = {
    symbol: import('vscode').DocumentSymbol;
    parent: import('vscode').DocumentSymbol | null;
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
    symbolStartLine?: number;
    symbolEndLine?: number;
}