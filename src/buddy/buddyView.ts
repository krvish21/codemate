import * as vscode from 'vscode';
import type {
	AnalysisRunResult,
	CodeMateSeverity,
	CodeMateViewLocation
} from '../types/types';
import { logger } from '../utils/logger';
import {
	createNonce,
	escapeHtml,
	getWebviewCsp,
	parseWebviewMessage
} from '../utils/webview';

export const CODEMATE_SIDEBAR_VIEW_ID = 'codemate.sidebarView';
export const CODEMATE_SIDEBAR_CONTAINER_ID = 'codemate';

export class CodeBuddyViewProvider implements vscode.WebviewViewProvider {
	private panel?: vscode.WebviewPanel;
	private view?: vscode.WebviewView;
	private result?: AnalysisRunResult;
	private currentPersonality = 'pragmatic';
	private viewLocation: CodeMateViewLocation;

	constructor(
		private readonly context: vscode.ExtensionContext,
		initialViewLocation: CodeMateViewLocation
	) {
		this.viewLocation = initialViewLocation;
	}

	resolveWebviewView(
		webviewView: vscode.WebviewView,
		_context: vscode.WebviewViewResolveContext,
		_token: vscode.CancellationToken
	) {
		this.view = webviewView;
		this.configureWebview(webviewView.webview);
		webviewView.webview.html = this.getHtml(webviewView.webview);
		webviewView.onDidDispose(() => {
			this.view = undefined;
		});
	}

	show() {
		if (this.viewLocation === 'sidebar') {
			void vscode.commands.executeCommand(
				`workbench.view.extension.${CODEMATE_SIDEBAR_CONTAINER_ID}`
			);
			return;
		}

		if (this.panel) {
			this.panel.reveal(vscode.ViewColumn.Beside);
			return;
		}

		this.panel = vscode.window.createWebviewPanel(
			'codemate.view',
			'CodeMate',
			vscode.ViewColumn.Beside,
			{ enableScripts: true }
		);
		this.configureWebview(this.panel.webview);
		this.panel.webview.html = this.getHtml(this.panel.webview);
		this.panel.onDidDispose(() => {
			this.panel = undefined;
		});
	}

	updateViewLocation(viewLocation: CodeMateViewLocation) {
		this.viewLocation = viewLocation;
		if (viewLocation !== 'panel') {
			this.panel?.dispose();
		}
		this.render();
	}

	updateHeader(personality: string) {
		this.currentPersonality = personality;
		this.render();
	}

	updateLoading(personality: string) {
		this.currentPersonality = personality;
		this.result = undefined;
		this.render(true);
	}

	update(result: AnalysisRunResult, personality: string) {
		this.currentPersonality = personality;
		this.result = result;
		this.render();
	}

	private configureWebview(webview: vscode.Webview) {
		webview.options = {
			enableScripts: true,
			localResourceRoots: [this.context.extensionUri]
		};

		webview.onDidReceiveMessage((message) => {
			const parsed = parseWebviewMessage(message);
			if (!parsed) {
				logger.warn('Ignored invalid webview message');
				return;
			}

			try {
				if (parsed.command === 'close') {
					if (this.viewLocation === 'panel') {
						this.panel?.dispose();
					}
					return;
				}

				if (parsed.command === 'rerunAnalysis') {
					void vscode.commands.executeCommand('codemate.analyze');
					return;
				}

				const editor = vscode.window.activeTextEditor;
				if (!editor) {
					return;
				}

				const line = Math.min(
					Math.max(parsed.line - 1, 0),
					Math.max(editor.document.lineCount - 1, 0)
				);
				const position = new vscode.Position(line, 0);
				editor.selection = new vscode.Selection(position, position);
				editor.revealRange(
					new vscode.Range(position, position),
					vscode.TextEditorRevealType.InCenter
				);
			} catch (error) {
				logger.error('Webview message handler failed', error);
			}
		});
	}

	private render(loading = false) {
		if (this.viewLocation === 'panel') {
			this.show();
		}

		if (this.panel) {
			this.panel.webview.html = this.getHtml(this.panel.webview, loading);
		}

		if (this.view) {
			this.view.webview.html = this.getHtml(this.view.webview, loading);
		}
	}

	private getHtml(webview: vscode.Webview, loading = false): string {
		const nonce = createNonce();
		const findings = this.result?.items ?? [];
		const groups = ['high', 'medium', 'low']
			.map((severity) => this.renderSeverityGroup(findings, severity as CodeMateSeverity))
			.join('');
		const rawOutput = escapeHtml(this.result?.rawOutput ?? '');
		const headerMeta = this.result
			? `${escapeHtml(this.result.provider)} • ${escapeHtml(this.result.model)}`
			: 'No analysis yet';
		const showCloseButton = this.viewLocation === 'panel';

		return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${getWebviewCsp(webview, nonce)}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style nonce="${nonce}">
	:root { --bg-primary:#1e1e1e; --bg-secondary:#252526; --bg-card:#2d2d30; --border:#3e3e42; --text-primary:#e4e4e4; --text-secondary:#a0a0a0; --accent:#7c3aed; --high:#ef4444; --medium:#f59e0b; --low:#22c55e; }
	*{box-sizing:border-box} body{background:var(--bg-primary);color:var(--text-primary);font-family:'Segoe UI',sans-serif;margin:0} .header,.footer{padding:12px 16px;background:var(--bg-secondary);border-bottom:1px solid var(--border)} .footer{border-top:1px solid var(--border);border-bottom:none;font-size:11px;color:var(--text-secondary)} .container{padding:16px} .row{display:flex;justify-content:space-between;align-items:center;gap:8px} .badge{font-size:11px;background:var(--accent);color:#fff;padding:4px 10px;border-radius:999px;text-transform:capitalize} .subtle{font-size:12px;color:var(--text-secondary)} .button{background:var(--bg-card);color:var(--text-primary);border:1px solid var(--border);border-radius:6px;padding:6px 10px;cursor:pointer} .group{margin-bottom:16px} .group h3{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-secondary)} .card{background:var(--bg-card);border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:8px;padding:12px;margin-bottom:10px} .sev-high{border-left-color:var(--high)} .sev-medium{border-left-color:var(--medium)} .sev-low{border-left-color:var(--low)} .line{background:rgba(124,58,237,.15);color:var(--accent);border:none;border-radius:4px;padding:2px 6px;cursor:pointer} .meta{display:flex;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--text-secondary);margin:8px 0} .fix,.raw{white-space:pre-wrap;background:#171717;border:1px solid var(--border);border-radius:6px;padding:10px;font-family:Consolas,monospace;font-size:12px;margin-top:8px} summary{cursor:pointer;color:var(--text-secondary)} .empty{color:var(--text-secondary);text-align:center;padding:24px 0} .loader{color:var(--text-secondary);text-align:center;padding:24px 0}
</style>
</head>
<body>
<div class="header">
	<div class="row">
		<div>
			<div class="row">
				<strong>CodeMate</strong>
				<span class="badge">${escapeHtml(this.currentPersonality)}</span>
			</div>
			<div class="subtle">${headerMeta}</div>
		</div>
		<div class="row">
			<button class="button" type="button" data-action="rerun">Re-run</button>
			${showCloseButton ? '<button class="button" type="button" data-action="close">Close</button>' : ''}
		</div>
	</div>
</div>
<div class="container">
	${loading ? '<div class="loader">Analyzing code...</div>' : ''}
	${!loading && findings.length === 0 ? '<div class="empty">No findings.</div>' : groups}
	${this.result ? `<details><summary>Raw model output</summary><div class="raw">${rawOutput}</div></details>` : ''}
</div>
<div class="footer">Problems panel and quick fixes stay in sync with findings.</div>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.addEventListener('click', (event) => {
	const target = event.target instanceof HTMLElement ? event.target : null;
	if (!target) return;
	const action = target.closest('[data-action]');
	if (action) {
		const value = action.getAttribute('data-action');
		if (value === 'close') vscode.postMessage({ command: 'close' });
		if (value === 'rerun') vscode.postMessage({ command: 'rerunAnalysis' });
	}
	const lineButton = target.closest('[data-line]');
	if (lineButton) {
		const line = Number.parseInt(lineButton.getAttribute('data-line') || '', 10);
		if (Number.isInteger(line) && line > 0) {
			vscode.postMessage({ command: 'jumpToLine', line });
		}
	}
});
</script>
</body>
</html>`;
	}

	private renderSeverityGroup(
		findings: NonNullable<CodeBuddyViewProvider['result']>['items'],
		severity: CodeMateSeverity
	): string {
		const items = findings.filter((item) => item.severity === severity);
		if (items.length === 0) {
			return '';
		}

		return `<section class="group">
			<h3>${severity} (${items.length})</h3>
			${items.map((item) => this.renderItem(item)).join('')}
		</section>`;
	}

	private renderItem(item: NonNullable<CodeBuddyViewProvider['result']>['items'][number]): string {
		const line = item.lineStart ?? item.line;
		return `<article class="card sev-${item.severity}">
			<div class="row">
				<strong>${escapeHtml(item.task)}</strong>
				${typeof line === 'number' ? `<button class="line" type="button" data-line="${line}">L${line}</button>` : ''}
			</div>
			<div class="meta">
				<span>${escapeHtml(item.category)}</span>
				<span>${escapeHtml(item.severity)}</span>
				<span>confidence ${Math.round(item.confidence * 100)}%</span>
			</div>
			<div>${escapeHtml(item.explanation)}</div>
			${item.steps.length > 0 ? `<ul>${item.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ul>` : ''}
			${item.fix ? `<details><summary>Suggested fix</summary><div class="fix">${escapeHtml(item.fix)}</div></details>` : ''}
		</article>`;
	}
}
