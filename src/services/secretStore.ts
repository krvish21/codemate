import * as vscode from 'vscode';
import type { AIProviderId } from '../providers/types';

const SECRET_PREFIX = 'provider-api-key:';

class SecretStore {
	private secrets?: vscode.SecretStorage;
	private cache = new Map<string, string>();

	initialize(context: vscode.ExtensionContext) {
		this.secrets = context.secrets;
	}

	getApiKey(provider: AIProviderId): string | undefined {
		return this.cache.get(this.getKey(provider));
	}

	async hydrate(providerIds: AIProviderId[]): Promise<void> {
		await Promise.all(
			providerIds.map(async (providerId) => {
				const value = await this.getApiKeyAsync(providerId);
				if (value) {
					this.cache.set(this.getKey(providerId), value);
				}
			})
		);
	}

	async getApiKeyAsync(provider: AIProviderId): Promise<string | undefined> {
		return this.secrets?.get(this.getKey(provider));
	}

	async setApiKey(provider: AIProviderId, value: string): Promise<void> {
		const trimmed = value.trim();
		await this.secrets?.store(this.getKey(provider), trimmed);
		this.cache.set(this.getKey(provider), trimmed);
	}

	async deleteApiKey(provider: AIProviderId): Promise<void> {
		await this.secrets?.delete(this.getKey(provider));
		this.cache.delete(this.getKey(provider));
	}

	private getKey(provider: AIProviderId): string {
		return `${SECRET_PREFIX}${provider}`;
	}
}

export const secretStore = new SecretStore();
