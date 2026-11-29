import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readEnvFiles } from '../../../src/shared/configs/env-files.ts';

describe('env files', () => {
	let directory = '';

	const writeEnvFile = (name: string, content: string): void => {
		writeFileSync(join(directory, name), content);
	};

	beforeEach(() => {
		directory = mkdtempSync(join(tmpdir(), 'env-files-'));
	});

	afterEach(() => {
		rmSync(directory, { recursive: true, force: true });
	});

	it('reads .env.local over .env.dev', () => {
		writeEnvFile('.env.dev', 'PORT=3000\nNODE_ENV=dev\n');
		writeEnvFile('.env.local', 'PORT=4000\n');

		expect(readEnvFiles('dev', directory)).toEqual({
			PORT: '4000',
			NODE_ENV: 'dev',
		});
	});

	it('treats a missing NODE_ENV as dev', () => {
		writeEnvFile('.env.dev', 'PORT=3000\n');

		expect(readEnvFiles(undefined, directory)).toEqual({ PORT: '3000' });
	});

	it('reads no dev files in other environments', () => {
		writeEnvFile('.env.dev', 'PORT=3000\n');
		writeEnvFile('.env.local', 'PORT=4000\n');

		expect(readEnvFiles('production', directory)).toEqual({});
		expect(readEnvFiles('e2e', directory)).toEqual({});
	});

	it('skips a missing file', () => {
		writeEnvFile('.env.local', 'PORT=4000\n');

		expect(readEnvFiles('dev', directory)).toEqual({ PORT: '4000' });
	});
});
