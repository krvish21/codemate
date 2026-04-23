import * as vscode from 'vscode';
import { findSymbolWithParent } from './symbolUtils';
import { AIContext } from '../types/types';

const MAX_CODE_LENGTH = 2000;

export async function buildAIContext(
    document: vscode.TextDocument,
    position?: vscode.Position
): Promise<AIContext | null> {
    try {
        if (!document) return null;

        const editor = vscode.window.activeTextEditor;

        const cursorPosition =
            position ??
            (editor && editor.document.uri.toString() === document.uri.toString()
                ? editor.selection.active
                : new vscode.Position(0, 0));

        const fullText = document.getText() || "";

        const cursorLineText = document.lineAt(
            Math.min(cursorPosition.line, document.lineCount - 1)
        ).text;

        const todos = (fullText.match(/TODO/g) || []).length;
        const totalLines = fullText.split('\n').length;

        const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
            'vscode.executeDocumentSymbolProvider',
            document.uri
        );

        let symbolName: string | undefined;
        let symbolType: string | undefined;
        let codeSnippet = "";
        let symbolStartLine: number | undefined;
        let symbolEndLine: number | undefined;

        if (symbols?.length) {
            const result = findSymbolWithParent(symbols, cursorPosition);

            if (result?.symbol) {
                symbolName = result.symbol.name;
                symbolType = vscode.SymbolKind[result.symbol.kind];

                const symbolRange = result.symbol.range;

                // ✅ NEW: capture start & end lines
                symbolStartLine = symbolRange.start.line;
                symbolEndLine = symbolRange.end.line;

                const symbolText = document.getText(symbolRange);
                codeSnippet = trimCode(symbolText);
            }
        }

        if (!codeSnippet) {
            codeSnippet = trimCode(fullText);
        }

        return {
            file: vscode.workspace.asRelativePath(document.uri),
            symbolName,
            symbolType,
            codeSnippet,
            cursorLine: cursorLineText,
            cursorLineNumber: cursorPosition.line,
            totalLines,
            todos,

            // ✅ NEW FIELDS
            symbolStartLine,
            symbolEndLine
        };
    } catch (err) {
        console.error('[CodeMate] contextBuilder error', err);
        return null;
    }
}

function trimCode(code: string): string {
    if (!code) return "";

    if (code.length <= MAX_CODE_LENGTH) return code;

    const half = Math.floor(MAX_CODE_LENGTH / 2);

    return (
        code.slice(0, half) +
        "\n// ... truncated ...\n" +
        code.slice(-half)
    );
}