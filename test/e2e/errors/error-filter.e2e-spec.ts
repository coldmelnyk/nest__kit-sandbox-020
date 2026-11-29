import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { responseBody } from '../../utils/response-body.ts';
import { useTestApp } from '../../utils/use-test-app.ts';

type Failure = { code: string; message: string; requestId: string };

describe('error filter', () => {
	const t = useTestApp();

	it('answers an unknown route with ErrorResponse: 404 NOT_FOUND and the request id in the body and the header', async () => {
		const response = await request(t.app.getHttpServer())
			.get('/kit-unknown-route')
			.expect(404);
		const body = responseBody<Failure>(response);
		expect(body.code).toBe('NOT_FOUND');
		expect(response.headers['x-request-id']).toBe(body.requestId);
	});
});
