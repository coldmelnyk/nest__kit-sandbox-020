import { describe, expect, it } from 'vitest';
import { responseBody } from '../../utils/response-body.ts';
import { isUniqueViolation } from '../../../src/shared/db/unique-violation.ts';

describe('roles', () => {
	it('responseBody refuses a body with a secret field', () => {
		expect(() =>
			responseBody({ body: { user: { passwordHash: 'x' } } }),
		).toThrow(/user\.passwordHash/);
		expect(responseBody<{ id: string }>({ body: { id: 'a' } })).toEqual({
			id: 'a',
		});
	});

	it('isUniqueViolation recognises a unique violation of Prisma', () => {
		expect(isUniqueViolation({ code: 'P2002' })).toBe(true);
		expect(isUniqueViolation(new Error('other'))).toBe(false);
	});
});
