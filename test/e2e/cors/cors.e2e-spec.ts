import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { useTestApp } from '../../utils/use-test-app.ts';

const SITE = 'https://site.example.com';
const ADMIN = 'http://localhost:4321';
const STRANGER = 'https://stranger.example.com';
const PATH = '/homepage-contents/en';
const ALLOWED_ORIGIN = 'access-control-allow-origin';

describe('CORS', () => {
	const t = useTestApp();

	const preflight = (origin: string, method: string): request.Test =>
		request(t.app.getHttpServer())
			.options(PATH)
			.set('Origin', origin)
			.set('Access-Control-Request-Method', method)
			.set('Access-Control-Request-Headers', 'content-type,x-admin-key');

	it('lets every listed site read the answer and the request id', async () => {
		for (const origin of [SITE, ADMIN]) {
			const response = await request(t.app.getHttpServer())
				.get(PATH)
				.set('Origin', origin)
				.expect(404);

			expect(response.headers[ALLOWED_ORIGIN]).toBe(origin);
			expect(response.headers['access-control-expose-headers']).toBe(
				'X-Request-Id',
			);
			expect(response.headers['vary']).toContain('Origin');
		}
	});

	it('allows a listed site to write with the admin key without asking for the key in the preflight', async () => {
		for (const method of ['POST', 'PATCH']) {
			const response = await preflight(ADMIN, method).expect(204);

			expect(response.headers[ALLOWED_ORIGIN]).toBe(ADMIN);
			expect(response.headers['access-control-allow-methods']).toBe(
				'GET,HEAD,POST,PATCH',
			);
			expect(response.headers['access-control-allow-headers']).toBe(
				'Content-Type,x-admin-key,X-Request-Id',
			);
		}
	});

	it('lets a listed site read a rejection', async () => {
		const withoutKey = await request(t.app.getHttpServer())
			.patch(PATH)
			.set('Origin', ADMIN)
			.send({})
			.expect(401);
		const brokenBody = await request(t.app.getHttpServer())
			.patch(PATH)
			.set('Origin', ADMIN)
			.set('Content-Type', 'application/json')
			.send('{')
			.expect(400);

		expect(withoutKey.headers[ALLOWED_ORIGIN]).toBe(ADMIN);
		expect(brokenBody.headers[ALLOWED_ORIGIN]).toBe(ADMIN);
	});

	it('gives a site outside the list no permission', async () => {
		const read = await request(t.app.getHttpServer())
			.get(PATH)
			.set('Origin', STRANGER)
			.expect(404);
		const asked = await preflight(STRANGER, 'PATCH').expect(204);

		expect(read.headers[ALLOWED_ORIGIN]).toBeUndefined();
		expect(asked.headers[ALLOWED_ORIGIN]).toBeUndefined();
	});
});
