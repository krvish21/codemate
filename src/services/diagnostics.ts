import * as vscode from 'vscode';
import { analysisState } from './analysisState';
import type { AnalysisItem, AnalysisRunResult, CodeMateSeverity } from '../types/types';

class DiagnosticsService {
	private collection?: vscode.DiagnosticCollection;

	initialize(context: vscode.ExtensionContext) {
		if (this.collection) {
			return;
		}

		this.collection = vscode.languages.createDiagnosticCollection('codemate');
		context.subscriptions.push(this.collection);
	}

	update(document: vscode.TextDocument, result: AnalysisRunResult) {
		const diagnostics = result.items.map((item) => this.toDiagnostic(document, item));
		this.collection?.set(document.uri, diagnostics);
		analysisState.set(document.uri, result);
	}

	clear(documentUri: vscode.Uri) {
		this.collection?.delete(documentUri);
		analysisState.delete(documentUri);
	}

	private toDiagnostic(
		document: vscode.TextDocument,
		item: AnalysisItem
	): vscode.Diagnostic {
		const startLine = Math.max((item.lineStart ?? item.line ?? 1) - 1, 0);
		const endLine = Math.max((item.lineEnd ?? item.lineStart ?? item.line ?? 1) - 1, 0);
		const range = new vscode.Range(
			new vscode.Position(startLine, 0),
			new vscode.Position(Math.min(endLine, Math.max(document.lineCount - 1, 0)), 0)
		);
		const message = `${item.task} [${item.category}] ${item.explanation}`;
		const diagnostic = new vscode.Diagnostic(
			range,
			message,
			toDiagnosticSeverity(item.severity)
		);
		diagnostic.source = 'CodeMate';
		diagnostic.code = item.id;
		return diagnostic;
	}
}

function toDiagnosticSeverity(severity: CodeMateSeverity): vscode.DiagnosticSeverity {
	switch (severity) {
		case 'high':
			return vscode.DiagnosticSeverity.Error;
		case 'medium':
			return vscode.DiagnosticSeverity.Warning;
		default:
			return vscode.DiagnosticSeverity.Information;
	}
}

export const diagnosticsService = new DiagnosticsService();
