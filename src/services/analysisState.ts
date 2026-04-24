import * as vscode from 'vscode';
import type { AnalysisRunResult } from '../types/types';

class AnalysisState {
	private byUri = new Map<string, AnalysisRunResult>();

	set(documentUri: vscode.Uri, result: AnalysisRunResult) {
		this.byUri.set(documentUri.toString(), result);
	}

	get(documentUri: vscode.Uri): AnalysisRunResult | undefined {
		return this.byUri.get(documentUri.toString());
	}

	delete(documentUri: vscode.Uri) {
		this.byUri.delete(documentUri.toString());
	}
}

export const analysisState = new AnalysisState();
