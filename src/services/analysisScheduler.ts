import * as vscode from 'vscode';

export class AnalysisScheduler {
	private timers = new Map<string, ReturnType<typeof setTimeout>>();

	schedule(document: vscode.TextDocument, delay: number, run: () => void) {
		const key = document.uri.toString();
		const existing = this.timers.get(key);
		if (existing) {
			clearTimeout(existing);
		}

		const timeout = setTimeout(() => {
			this.timers.delete(key);
			run();
		}, delay);

		this.timers.set(key, timeout);
	}
}
