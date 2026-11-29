import { describe, expect, it } from 'vitest';
import { checkOpenApi } from '../../../.claude/kit/openapi-contract.mjs';
import { buildOpenApi } from '../../../src/app/openapi.ts';
import { useTestApp } from '../../utils/use-test-app.ts';

describe('API document', () => {
	const t = useTestApp();

	it('follows api.md', () => {
		expect(
			checkOpenApi(buildOpenApi(t.app), {
				errorResponse: 'ErrorResponse',
			}),
		).toEqual([]);
	});
});
