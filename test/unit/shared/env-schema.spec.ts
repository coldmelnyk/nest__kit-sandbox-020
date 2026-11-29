import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { EnvironmentVariables } from '../../../src/shared/configs/env.schema.ts';

const environment = (
	variables: Record<string, string | undefined>,
): EnvironmentVariables =>
	plainToInstance(EnvironmentVariables, {
		NODE_ENV: 'e2e',
		PORT: '3000',
		DATABASE_URL: 'postgresql://example.invalid/db',
		ADMIN_API_KEY: 'a'.repeat(32),
		...variables,
	});

const invalid = (variables: Record<string, string | undefined>): string[] =>
	validateSync(environment(variables)).map((error) => error.property);

const invalidKeys = (adminKey: string | undefined): string[] =>
	invalid({ ADMIN_API_KEY: adminKey });

describe('environment schema', () => {
	it('reads the allowed origins as a list, empty when not set', () => {
		expect(environment({}).CORS_ALLOWED_ORIGINS).toEqual([]);
		expect(invalid({})).toEqual([]);
		expect(
			environment({ CORS_ALLOWED_ORIGINS: '' }).CORS_ALLOWED_ORIGINS,
		).toEqual([]);

		const listed = {
			CORS_ALLOWED_ORIGINS:
				'https://site.example.com, http://localhost:5173,',
		};
		expect(environment(listed).CORS_ALLOWED_ORIGINS).toEqual([
			'https://site.example.com',
			'http://localhost:5173',
		]);
		expect(invalid(listed)).toEqual([]);
	});

	it('refuses an origin a browser would never send', () => {
		const wrong = [
			'*',
			'null',
			'https://*.example.com',
			'site.example.com',
			'https://site.example.com/',
			'https://site.example.com/home',
			'https://site.example.com:443',
			'https://SITE.example.com',
			'ftp://site.example.com',
			'https://site.example.com;https://other.example.com',
		];

		for (const origin of wrong) {
			expect([origin, invalid({ CORS_ALLOWED_ORIGINS: origin })]).toEqual(
				[origin, ['CORS_ALLOWED_ORIGINS']],
			);
		}
	});

	it('refuses a missing or short admin key', () => {
		expect(invalidKeys(undefined)).toEqual(['ADMIN_API_KEY']);
		expect(invalidKeys('')).toEqual(['ADMIN_API_KEY']);
		expect(invalidKeys('a'.repeat(31))).toEqual(['ADMIN_API_KEY']);
		expect(invalidKeys('a'.repeat(32))).toEqual([]);
	});
});
