import { BuddyInteractionConfig } from '../types/types';
import { invokeAI } from '../analysis/analyser';
import { updateStatusBar } from './buddyUI';
import { CodeBuddyViewProvider } from './buddyView';

export async function triggerBuddyInteraction(
    config: BuddyInteractionConfig,
    viewProvider: CodeBuddyViewProvider
) {
    try {
        updateStatusBar(`$(sync~spin) CodeMate: ${config.personality}`);

        viewProvider.updateLoading(config.personality);

        const result = await invokeAI(config.document, config.personality);

        viewProvider.update(result, config.personality);

        updateStatusBar(`$(check) CodeMate: ${config.personality}`);
    } catch (err) {
        console.error('[CodeMate] controller error', err);

        viewProvider.update(
            [{ task: "Failed to analyze", steps: ["Retry", "Check logs"] }],
            config.personality
        );

        updateStatusBar(`$(error) CodeMate`);
    }
}