import * as vscode from 'vscode';
import { analysisState } from './analysisState';

export class CodeMateCodeActionProvider implements vscode.CodeActionProvider {
	static readonly providedCodeActionKinds = [vscode.CodeActionKind.QuickFix];

	provideCodeActions(
		document: vscode.TextDocument,
		range: vscode.Range | vscode.Selection,
		context: vscode.CodeActionContext
	): vscode.CodeAction[] {
		const result = analysisState.get(document.uri);
		if (!result) {
			return [];
		}

		return context.diagnostics
			.map((diagnostic) => {
				const item = result.items.find((candidate) => candidate.id === diagnostic.code);
				if (!item) {
					return undefined;
				}

				const actions: vscode.CodeAction[] = [];

				if (item.fix) {
					const copyFix = new vscode.CodeAction(
						'CodeMate: Copy suggested fix',
						vscode.CodeActionKind.QuickFix
					);
					copyFix.command = {
						command: 'codemate.copyFix',
						title: 'Copy suggested fix',
						arguments: [item.fix]
					};
					copyFix.diagnostics = [diagnostic];
					actions.push(copyFix);
				}

				const rerun = new vscode.CodeAction(
					'CodeMate: Re-run analysis',
					vscode.CodeActionKind.QuickFix
				);
				rerun.command = {
					command: 'codemate.analyze',
					title: 'Re-run analysis'
				};
				rerun.diagnostics = [diagnostic];
				actions.push(rerun);

				return actions;
			})
			.flat()
			.filter((action): action is vscode.CodeAction => Boolean(action));
	}
}
