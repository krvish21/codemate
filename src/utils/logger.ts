import * as vscode from 'vscode';

class Logger {
	private channel?: vscode.OutputChannel;

	initialize(context: vscode.ExtensionContext) {
		if (this.channel) {
			return;
		}

		this.channel = vscode.window.createOutputChannel('CodeMate');
		context.subscriptions.push(this.channel);
	}

	info(message: string, metadata?: unknown) {
		this.append('INFO', message, metadata);
	}

	warn(message: string, metadata?: unknown) {
		this.append('WARN', message, metadata);
	}

	error(message: string, error?: unknown) {
		this.append('ERROR', message, error);
	}

	private append(level: 'INFO' | 'WARN' | 'ERROR', message: string, data?: unknown) {
		const prefix = `[${new Date().toISOString()}] [${level}]`;
		const suffix = data === undefined ? '' : ` ${this.serialize(data)}`;
		this.channel?.appendLine(`${prefix} ${message}${suffix}`);
	}

	private serialize(data: unknown): string {
		if (data instanceof Error) {
			return data.stack || `${data.name}: ${data.message}`;
		}

		if (typeof data === 'string') {
			return data;
		}

		try {
			return JSON.stringify(data);
		} catch {
			return String(data);
		}
	}
}

export const logger = new Logger();
