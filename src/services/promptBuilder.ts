import { BASE_SYSTEM_PROMPT } from '../aiPersona/prompts';
import { PERSONALITIES, type PersonalityKey } from '../aiPersona/personalities';
import type { AIContext } from '../types/types';

export function buildPrompt(
	context: AIContext,
	perspective: PersonalityKey
): string {
	return `
${BASE_SYSTEM_PROMPT}

${PERSONALITIES[perspective]}

Return only valid JSON.
Schema:
{
  "findings": [
    {
      "lineStart": number,
      "lineEnd": number,
      "severity": "high" | "medium" | "low",
      "category": "security" | "performance" | "maintainability" | "correctness" | "product" | "style" | "robustness" | "testing" | "other",
      "confidence": number,
      "task": string,
      "explanation": string,
      "steps": string[],
      "fix": string
    }
  ]
}

Rules:
- Max 10 findings
- confidence must be 0 to 1
- lineStart and lineEnd must be valid 1-based line numbers from available code
- if no issue, return {"findings":[]}
- no markdown
- no prose outside JSON

Context:
- File: ${context.file}
- Language: ${context.languageId}
- Symbol: ${context.symbolName ?? 'unknown'}
- Symbol Type: ${context.symbolType ?? 'unknown'}
- Cursor Line Number: ${context.cursorLineNumber + 1}
- Cursor Line Text: "${context.cursorLine}"
- Total Lines: ${context.totalLines}
- TODO Count: ${context.todos}
${getLineRangePrompt(context)}
${getSelectionPrompt(context)}
${getChangedLinesPrompt(context)}

Code:
\`\`\`
${context.codeSnippet}
\`\`\`

Review this code.
`;
}

function getLineRangePrompt(context: AIContext): string {
	if (
		typeof context.symbolStartLine === 'number' &&
		typeof context.symbolEndLine === 'number'
	) {
		return `- Symbol Line Range: ${context.symbolStartLine + 1}-${context.symbolEndLine + 1}`;
	}

	return '- Symbol Line Range: unavailable';
}

function getSelectionPrompt(context: AIContext): string {
	if (!context.selectionText) {
		return '- Selection: unavailable';
	}

	return `- Selection Present: yes\n- Selection Text: "${context.selectionText}"`;
}

function getChangedLinesPrompt(context: AIContext): string {
	if (context.changedLineRanges.length === 0) {
		return '- Changed Lines: unavailable';
	}

	const ranges = context.changedLineRanges
		.map((range) => `${range.start}-${range.end}`)
		.join(', ');
	return `- Changed Lines: ${ranges}`;
}
