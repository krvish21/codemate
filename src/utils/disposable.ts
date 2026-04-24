export function disposeAll(items: Array<{ dispose(): void } | undefined>) {
	for (const item of items) {
		item?.dispose();
	}
}
