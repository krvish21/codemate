import * as assert from 'assert';
import * as vscode from 'vscode';
import { PERSONALITIES, type PersonalityKey } from '../aiPersona/personalities';
import { createFallbackAnalysis } from '../analysis/analyser';
import { getProvider, getProviderIds } from '../providers/registry';
import { parseAnalysisResponse } from '../services/analysisParser';
import { debounce } from '../utils/debounce';
import { escapeHtml, parseWebviewMessage } from '../utils/webview';

suite('CodeMate Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	suite('debounce', () => {
		test('should delay function execution', async () => {
			let counter = 0;
			const fn = debounce(() => { counter++; }, 100);

			fn();
			fn();
			fn();

			assert.strictEqual(counter, 0, 'Function should not have executed yet');

			// Wait for debounce to complete
			await new Promise(resolve => setTimeout(resolve, 150));

			assert.strictEqual(counter, 1, 'Function should have executed once');
		});

		test('should only execute once for multiple rapid calls', async () => {
			let counter = 0;
			const fn = debounce(() => { counter++; }, 50);

			fn();
			fn();
			fn();
			fn();
			fn();

			await new Promise(resolve => setTimeout(resolve, 100));

			assert.strictEqual(counter, 1, 'Function should have executed only once');
		});
	});

	suite('personalities', () => {
		test('should have all required personalities', () => {
			const required: PersonalityKey[] = ['pragmatic', 'performance', 'maintainability', 'security', 'product'];

			required.forEach((p) => {
				assert.ok(PERSONALITIES[p], `Personality '${p}' should exist`);
			});
		});

		test('should have non-empty personality descriptions', () => {
			Object.entries(PERSONALITIES).forEach(([name, description]) => {
				assert.ok(description.length > 0, `Personality '${name}' should have a description`);
			});
		});
	});

	suite('parseAnalysisResponse', () => {
		test('should parse valid AI response', () => {
			const text = `
- L10: Fix memory leak | Remove event listener; Add cleanup function
- L25: Add input validation | Check for null; Sanitize input
- L30: Improve error handling | Add try-catch; Log errors
            `.trim();

			const result = parseAnalysisResponse(
				JSON.stringify({
					findings: [
						{
							lineStart: 10,
							lineEnd: 10,
							severity: 'high',
							category: 'robustness',
							confidence: 0.9,
							task: 'Fix memory leak',
							explanation: 'Listener is never removed.',
							steps: ['Remove event listener', 'Add cleanup function'],
							fix: 'return () => removeListener();'
						},
						{
							lineStart: 25,
							lineEnd: 25,
							severity: 'medium',
							category: 'security',
							confidence: 0.8,
							task: 'Add input validation',
							explanation: 'Input can be null.',
							steps: ['Check for null', 'Sanitize input'],
							fix: 'if (!input) return;'
						},
						{
							lineStart: 30,
							lineEnd: 30,
							severity: 'low',
							category: 'robustness',
							confidence: 0.6,
							task: 'Improve error handling',
							explanation: 'Failure path is silent.',
							steps: ['Add try-catch', 'Log errors'],
							fix: 'try {} catch (error) {}'
						}
					]
				}),
				'app.ts'
			);

			assert.strictEqual(result.length, 3);
			assert.strictEqual(result[0].line, 10);
			assert.strictEqual(result[0].task, 'Fix memory leak');
			assert.strictEqual(result[0].steps.length, 2);
		});

		test('should handle empty response', () => {
			const text = '';

			const result = parseAnalysisResponse(text, 'app.ts');

			assert.strictEqual(result.length, 0);
		});

		test('should handle malformed response', () => {
			const text = `
This is not a valid response
Just some random text
No tasks here
            `.trim();

			const result = parseAnalysisResponse(text, 'app.ts');

			assert.strictEqual(result.length, 0);
		});
	});

	suite('fallbackResponse', () => {
		test('should return valid fallback structure', () => {
			const fallback = createFallbackAnalysis();

			assert.strictEqual(fallback.length, 1);
			assert.strictEqual(fallback[0].task, 'Unable to analyze code');
			assert.strictEqual(fallback[0].steps.length, 2);
		});
	});

	suite('providers', () => {
		test('should expose supported providers', () => {
			assert.deepStrictEqual(getProviderIds(), [
				'gemini',
				'openai',
				'anthropic',
				'openrouter',
				'ollama'
			]);
		});

		test('should resolve provider metadata', () => {
			const provider = getProvider('gemini');
			assert.strictEqual(provider.id, 'gemini');
			assert.strictEqual(provider.name, 'Gemini');
		});
	});

	suite('webview security', () => {
		test('should escape html content', () => {
			assert.strictEqual(
				escapeHtml('<script>alert("x")</script>'),
				'&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
			);
		});

		test('should accept valid jump messages only', () => {
			assert.deepStrictEqual(parseWebviewMessage({ command: 'jumpToLine', line: 10 }), {
				command: 'jumpToLine',
				line: 10
			});
			assert.deepStrictEqual(parseWebviewMessage({ command: 'rerunAnalysis' }), {
				command: 'rerunAnalysis'
			});
			assert.strictEqual(
				parseWebviewMessage({ command: 'jumpToLine', line: '10' }),
				undefined
			);
			assert.strictEqual(parseWebviewMessage({ command: 'unknown' }), undefined);
		});
	});
});
