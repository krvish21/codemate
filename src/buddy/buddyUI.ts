import * as vscode from 'vscode';

let statusBarItem: vscode.StatusBarItem;

export function createStatusBar(
    context: vscode.ExtensionContext,
    personality: string
) {
    statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Right,
        100
    );

    statusBarItem.command = 'codemate.buddyClick';
    statusBarItem.tooltip = 'Switch CodeMate perspective';

    updateStatusBar(`$(pulse) CodeMate: ${personality}`);

    statusBarItem.show();
    context.subscriptions.push(statusBarItem);
}

export function updateStatusBar(text: string) {
    if (statusBarItem) statusBarItem.text = text;
}