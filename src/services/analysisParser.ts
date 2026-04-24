import { randomUUID } from 'crypto';
import type { AnalysisItem, CodeMateCategory, CodeMateSeverity } from '../types/types';
import { logger } from '../utils/logger';

type RawFinding = {
	lineStart?: unknown;
	lineEnd?: unknown;
	severity?: unknown;
	category?: unknown;
	confidence?: unknown;
	task?: unknown;
	explanation?: unknown;
	steps?: unknown;
	fix?: unknown;
};

export function parseAnalysisResponse(text: string, file: string): AnalysisItem[] {
	try {
		const payload = JSON.parse(extractJson(text)) as { findings?: RawFinding[] };
		if (!Array.isArray(payload.findings)) {
			return [];
		}

		return payload.findings
			.map((finding) => toAnalysisItem(finding, file))
			.filter((item): item is AnalysisItem => item !== undefined);
	} catch (error) {
		logger.warn('Failed to parse analysis response', error);
		return [];
	}
}

function extractJson(text: string): string {
	const trimmed = text.trim();
	if (trimmed.startsWith('{')) {
		return trimmed;
	}

	const start = trimmed.indexOf('{');
	const end = trimmed.lastIndexOf('}');
	return start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed;
}

function toAnalysisItem(finding: RawFinding, file: string): AnalysisItem | undefined {
	const task = normalizeString(finding.task);
	const explanation = normalizeString(finding.explanation);
	const steps = Array.isArray(finding.steps)
		? finding.steps.map(normalizeString).filter(Boolean)
		: [];

	if (!task || !explanation) {
		return undefined;
	}

	const lineStart = normalizePositiveInteger(finding.lineStart);
	const lineEnd = normalizePositiveInteger(finding.lineEnd) ?? lineStart;
	const line = lineStart;

	return {
		id: randomUUID(),
		file,
		line,
		lineStart,
		lineEnd,
		severity: normalizeSeverity(finding.severity),
		category: normalizeCategory(finding.category),
		confidence: normalizeConfidence(finding.confidence),
		task,
		explanation,
		steps,
		fix: normalizeString(finding.fix) || undefined
	};
}

function normalizeString(value: unknown): string {
	return typeof value === 'string' ? value.trim() : '';
}

function normalizePositiveInteger(value: unknown): number | undefined {
	return typeof value === 'number' && Number.isInteger(value) && value > 0
		? value
		: undefined;
}

function normalizeSeverity(value: unknown): CodeMateSeverity {
	return value === 'high' || value === 'medium' ? value : 'low';
}

function normalizeCategory(value: unknown): CodeMateCategory {
	switch (value) {
		case 'security':
		case 'performance':
		case 'maintainability':
		case 'correctness':
		case 'product':
		case 'style':
		case 'robustness':
		case 'testing':
			return value;
		default:
			return 'other';
	}
}

function normalizeConfidence(value: unknown): number {
	return typeof value === 'number' && value >= 0 && value <= 1 ? value : 0.5;
}
