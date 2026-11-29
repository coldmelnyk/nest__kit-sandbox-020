import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Locally NODE_ENV and DATABASE_URL come from .env.e2e; CI sets them itself and has no such file.
// The file wins over NODE_ENV=test that Vitest sets before reading this config.
const LOCAL_ENV_FILE = '.env.e2e';
if (existsSync(LOCAL_ENV_FILE)) {
	Object.assign(process.env, parseEnv(readFileSync(LOCAL_ENV_FILE, 'utf8')));
}

// One database for all files: migrations once before the run, files one after another.
const CONFIG = defineConfig({
	plugins: [swc.vite({ module: { type: 'es6' } })],
	test: {
		include: ['test/e2e/**/*.e2e-spec.ts'],
		globalSetup: ['test/setup/global-setup.ts'],
		fileParallelism: false,
		env: {
			PORT: '3999',
			ADMIN_API_KEY: 'e2e-secret-not-a-real-key-000000000000',
			CORS_ALLOWED_ORIGINS:
				'https://site.example.com,http://localhost:4321',
		},
	},
});

export default CONFIG;
