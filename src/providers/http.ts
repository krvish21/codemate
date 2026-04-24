import { logger } from '../utils/logger';

const DEFAULT_TIMEOUT_MS = 30_000;

export async function postJson<TResponse>(
	url: string,
	init: {
		body: unknown;
		headers?: Record<string, string>;
		signal?: AbortSignal;
		timeoutMs?: number;
	}
): Promise<TResponse> {
	const controller = new AbortController();
	const timeout = setTimeout(
		() => controller.abort(),
		init.timeoutMs ?? DEFAULT_TIMEOUT_MS
	);

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...init.headers
			},
			body: JSON.stringify(init.body),
			signal: init.signal ?? controller.signal
		});

		if (!response.ok) {
			const responseText = await safeReadText(response);
			throw new Error(
				`HTTP ${response.status} ${response.statusText}: ${responseText || 'empty response'}`
			);
		}

		return (await response.json()) as TResponse;
	} catch (error) {
		logger.error('HTTP request failed', { error, url });
		throw error;
	} finally {
		clearTimeout(timeout);
	}
}

async function safeReadText(response: Response): Promise<string> {
	try {
		return await response.text();
	} catch {
		return '';
	}
}
