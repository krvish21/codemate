import * as vscode from 'vscode';
import { SymbolWithParent } from '../types/types';

export function findSymbolWithParent(
    symbols: vscode.DocumentSymbol[],
    position: vscode.Position,
    parent: vscode.DocumentSymbol | null = null
): SymbolWithParent | undefined {
    for (const symbol of symbols) {
        if (symbol.range.contains(position)) {
            const child = findSymbolWithParent(symbol.children, position, symbol);
            return child || { symbol, parent };
        }
    }
    return undefined;
}