import * as vscode from 'vscode';

type TodoItem = {
	line?: number;
	task: string;
	steps: string[];
};

export class CodeBuddyViewProvider {
	private _panel?: vscode.WebviewPanel;
	private _latestContent = '';
	private _currentPersonality = 'pragmatic';

	constructor(private readonly _context: vscode.ExtensionContext) { }

	// 🔹 Show panel
	show() {
		if (this._panel) {
			this._panel.reveal();
			return;
		}

		this._panel = vscode.window.createWebviewPanel(
			'codemate.view',
			'CodeMate',
			vscode.ViewColumn.Beside,
			{ enableScripts: true }
		);

		this._panel.webview.onDidReceiveMessage((msg) => {
			try {
				if (msg.command === 'jumpToLine') {
					const editor = vscode.window.activeTextEditor;
					if (!editor) return;

					const line = Math.max(0, (msg.line || 1) - 1);
					const position = new vscode.Position(line, 0);

					editor.selection = new vscode.Selection(position, position);
					editor.revealRange(
						new vscode.Range(position, position),
						vscode.TextEditorRevealType.InCenter
					);
				}
			} catch (err) {
				console.error('[CodeMate] message handler error', err);
			}
		});

		this._panel.webview.html = this.getHtml();

		this._panel.onDidDispose(() => {
			this._panel = undefined;
		});
	}

	// 🔹 Update only header
	updateHeader(personality: string) {
		this._currentPersonality = personality;
		this.render();
	}

	// 🔹 Loading state
	updateLoading(personality: string) {
		this._currentPersonality = personality;
		this._latestContent =
			"- Loading | preparing context; analyzing code; generating suggestions";

		this.render(true);
	}

	// 🔹 Update content
	update(content: string | TodoItem[], personality: string) {
		this._currentPersonality = personality;

		this._latestContent =
			typeof content === 'string'
				? content
				: content
					.map(
						(i) =>
							`- ${i.line ? `L${i.line}: ` : ''}${i.task} | ${i.steps.join(
								'; '
							)}`
					)
					.join('\n');

		this.render();
	}

	private render(loading = false) {
		this.show();
		if (this._panel) {
			this._panel.webview.html = this.getHtml(loading);
		}
	}

	// 🔹 Parse AI output
	private parse(text: string): TodoItem[] {
		try {
			return text
				.split('\n')
				.filter((l) => l.startsWith('- '))
				.map((l) => {
					const cleaned = l.replace('- ', '');

					const match = cleaned.match(/^L(\d+):\s*(.*)$/);

					let line: number | undefined;
					let rest = cleaned;

					if (match) {
						line = parseInt(match[1], 10);
						rest = match[2];
					}

					const [task, steps] = rest.split('|');

					return {
						line,
						task: task?.trim() || '',
						steps: steps
							? steps.split(';').map((s) => s.trim()).filter(Boolean)
							: []
					};
				});
		} catch (err) {
			console.error('[CodeMate] parse error', err);
			return [];
		}
	}

	// 🔹 HTML UI
	private getHtml(loading = false): string {
		const items = this.parse(this._latestContent);

		return `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
	body {
		background: #1e1e1e;
		color: #ddd;
		font-family: system-ui;
		margin: 0;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 12px;
		border-bottom: 1px solid #333;
		background: #252526;
	}

	.title {
		font-size: 14px;
		font-weight: 600;
	}

	.badge {
		font-size: 11px;
		background: #007acc;
		padding: 2px 6px;
		border-radius: 6px;
	}

	.container {
		padding: 10px;
	}

	.card {
		background: #2a2d2e;
		border-radius: 8px;
		padding: 10px;
		margin-bottom: 10px;
		border: 1px solid #333;
	}

	.task {
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 500;
	}

	.line {
		color: #4fc3f7;
		cursor: pointer;
		font-size: 12px;
	}

	.steps {
		margin-top: 6px;
		padding-left: 20px;
		font-size: 12px;
		opacity: 0.8;
	}

	.loader {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		opacity: 0.7;
		margin-bottom: 10px;
	}

	.spinner {
		width: 12px;
		height: 12px;
		border: 2px solid #555;
		border-top: 2px solid #4fc3f7;
		border-radius: 50%;
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		0% { transform: rotate(0deg); }
		100% { transform: rotate(360deg); }
	}

	input[type="checkbox"] {
		accent-color: #4fc3f7;
		cursor: pointer;
	}
</style>
</head>

<body>

<div class="header">
	<div class="title">⚡ CodeMate</div>
	<div class="badge">${this._currentPersonality}</div>
</div>

<div class="container">

	${loading ? `
	<div class="loader">
		<div class="spinner"></div>
		<span>Analyzing code...</span>
	</div>
	` : ''}

	${items.length === 0 && !loading ? `
		<div style="opacity:0.6;font-size:12px;">
			No suggestions available
		</div>
	` : ''}

	${items.map(item => `
		<div class="card">
			<div class="task">
				<input type="checkbox"/>
				${item.line ? `
					<span class="line" onclick="jumpToLine(${item.line})">
						L${item.line}
					</span>
				` : ''}
				<span>${item.task}</span>
			</div>

			${item.steps.length ? `
				<div class="steps">
					${item.steps.map(step => `<div>• ${step}</div>`).join('')}
				</div>
			` : ''}
		</div>
	`).join('')}

</div>

<script>
	const vscode = acquireVsCodeApi();

	function jumpToLine(line) {
		vscode.postMessage({
			command: 'jumpToLine',
			line
		});
	}
</script>

</body>
</html>
`;
	}
}