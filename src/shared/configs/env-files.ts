import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

// The stronger file comes first (config.md, «Окружения»).
const ENV_FILES: Readonly<Record<string, readonly string[]>> = {
	dev: ['.env.local', '.env.dev'],
};

// npm run start:dev sets no NODE_ENV; production always sets it, and has no dev files anyway.
const DEFAULT_ENVIRONMENT = 'dev';

export const readEnvFiles = (
	nodeEnv: string | undefined,
	directory: string,
): Record<string, string> => {
	const files = ENV_FILES[nodeEnv ?? DEFAULT_ENVIRONMENT] ?? [];
	const values: Record<string, string> = {};
	for (const file of [...files].reverse()) {
		const path = join(directory, file);
		if (existsSync(path)) {
			Object.assign(values, parseEnv(readFileSync(path, 'utf8')));
		}
	}
	return values;
};
