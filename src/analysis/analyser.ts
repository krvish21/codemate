import { PERSONALITIES } from '../aiPersona/personalities';
import { BASE_SYSTEM_PROMPT } from '../aiPersona/prompts';
import { AIContext } from '../types/types';
import { buildAIContext } from './contextBuilder';
import * as vscode from 'vscode';

//const API_KEY = 'AIzaSyDgD7hzLXoMf439Fpl08fblzbNQWg1POu8';
const API_KEY = 'AIzaSyDsuWWJZxrgTe2NX48VwAAC5jR87Y4MhHw';

export async function invokeAI(
    document: vscode.TextDocument,
    personality: keyof typeof PERSONALITIES
): Promise<{ task: string; steps: string[] }[]> {
    try {
        if (!document) return fallbackResponse();

        const context = await buildAIContext(document);
        if (!context) return fallbackResponse();

        const prompt = buildPrompt(context, personality);

        if (!API_KEY) return fallbackResponse();

        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({ apiKey: API_KEY });

        const result = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt
        });

        if (!result?.text) return fallbackResponse();

        const parsed = parseAIResponse(result.text);
        return parsed.length ? parsed : fallbackResponse();

    } catch (err) {
        console.error('[CodeMate] invokeAI error', err);
        return fallbackResponse();
    }
}

export function buildPrompt(context: AIContext, perspective: keyof typeof PERSONALITIES) {
    return `
${BASE_SYSTEM_PROMPT}

${PERSONALITIES[perspective]}

Context:
- File: ${context.file}
- Symbol: ${context.symbolName ?? "unknown"}
- Line: "${context.cursorLine}"
- Line Start: "${context.symbolStartLine}"
- Line End: "${context.symbolEndLine}"
- TODOs: ${context.todos}

Code:
\`\`\`
${context.codeSnippet}
\`\`\`

Review this code.
`;
}

function parseAIResponse(text: string) {
    try {
        return text
            .split('\n')
            .map(l => l.trim())
            .filter(l => l.startsWith('- '))
            .slice(0, 3)
            .map(line => {
                const cleaned = line.replace('- ', '');
                const [task, steps] = cleaned.split('|');

                return {
                    task: task?.trim() || 'Unknown task',
                    steps: steps
                        ? steps.split(';').map(s => s.trim()).filter(Boolean)
                        : []
                };
            });
    } catch {
        return [];
    }
}

function fallbackResponse(): { task: string; steps: string[] }[] {
    return [
        {
            task: "Unable to analyze code",
            steps: ["Check configuration", "Retry operation"]
        }
    ];
}