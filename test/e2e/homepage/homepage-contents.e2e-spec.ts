import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { HomepageContentRepository } from '../../../src/modules/homepage/ports/homepage-content.repository.ts';
import type { HomepageContent } from '../../../src/modules/homepage/presentation/dto/homepage-content.dto.ts';
import { Clock } from '../../../src/shared/clock/clock.ts';
import { ConfigService } from '../../../src/shared/configs/config.service.ts';
import { DbService } from '../../../src/shared/db/db.service.ts';
import { Transactions } from '../../../src/shared/db/transactions.ts';
import { homepageContentRequest } from '../../factories/homepage.factory.ts';
import { cleanDatabase } from '../../utils/clean-database.ts';
import { responseBody } from '../../utils/response-body.ts';
import { runOverlapped } from '../../utils/run-overlapped.ts';
import { useTestApp } from '../../utils/use-test-app.ts';

type Failure = { code: string; details?: Record<string, unknown> };

const PATH = '/homepage-contents';
const CREATED_AT = '2026-01-10T12:00:00.000Z';
const UPDATED_AT = '2026-01-11T09:30:00.123Z';
const OTHER_ID = '0193a4b2-2222-7000-8000-000000000002';

const valid = homepageContentRequest();
const product = valid.products[0];

const INVALID: [string, object][] = [
	['a missing block', { hero: undefined }],
	['a null block', { about: null }],
	['a block that is a list', { hero: [valid.hero] }],
	['an empty text', { hero: { ...valid.hero, title: '' } }],
	['a blank text', { hero: { ...valid.hero, title: '   ' } }],
	['a too long text', { hero: { ...valid.hero, title: 'a'.repeat(121) } }],
	['a NUL character', { hero: { ...valid.hero, title: 'a\u0000b' } }],
	['half of a surrogate pair', { hero: { ...valid.hero, title: 'a\ud800' } }],
	[
		'a javascript link',
		{ products: [{ ...product, linkUrl: 'javascript:alert(1)' }] },
	],
	[
		'an http file',
		{ hero: { ...valid.hero, imageUrl: 'http://example.com/a.jpg' } },
	],
	[
		'a link to another host without a scheme',
		{ products: [{ ...product, linkUrl: '//example.com/a' }] },
	],
	[
		'a link with a backslash',
		{ products: [{ ...product, linkUrl: '/\\example.com' }] },
	],
	[
		'a missing nested object',
		{ combat: { ...valid.combat, button: undefined } },
	],
	['an unknown icon', { features: [{ icon: 'tank', label: 'Test' }] }],
	['no product cards', { products: [] }],
	['five product cards', { products: Array(5).fill(product) }],
	['thirteen features', { features: Array(13).fill(valid.features[0]) }],
	['a null in a list', { features: [null] }],
	['a list in a list', { features: [[valid.features[0]]] }],
	['a string in a list', { products: ['card'] }],
	['no paragraphs', { about: { ...valid.about, paragraphs: [] } }],
	['a blank paragraph', { about: { ...valid.about, paragraphs: [' '] } }],
	['a number paragraph', { about: { ...valid.about, paragraphs: [1] } }],
	['an unknown locale', { locale: 'de' }],
	['an id that is not a UUID', { id: 'first' }],
];

describe('homepage contents', () => {
	let now = CREATED_AT;
	const t = useTestApp((builder) =>
		builder.overrideProvider(Clock).useValue({ now: () => new Date(now) }),
	);

	beforeEach(async () => {
		now = CREATED_AT;
		await cleanDatabase(t.app.get(DbService));
	});

	const adminKey = (): string =>
		t.app.get(ConfigService).values.ADMIN_API_KEY;

	const read = (locale: string): request.Test =>
		request(t.app.getHttpServer()).get(`${PATH}/${locale}`);

	const create = (content: object): request.Test =>
		request(t.app.getHttpServer())
			.post(PATH)
			.set('X-Admin-Key', adminKey())
			.send(content);

	const update = (locale: string, blocks: object): request.Test =>
		request(t.app.getHttpServer())
			.patch(`${PATH}/${locale}`)
			.set('X-Admin-Key', adminKey())
			.send(blocks);

	const saved = { ...valid, createdAt: CREATED_AT, updatedAt: CREATED_AT };

	it('creates the content and reads it back without a key', async () => {
		const created = await create(valid).expect(201);
		expect(responseBody<HomepageContent.Card>(created)).toEqual(saved);

		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(saved);
	});

	it('stores no unknown fields', async () => {
		await create({
			...valid,
			extra: 'x',
			hero: { ...valid.hero, extra: 'x' },
			combat: {
				...valid.combat,
				button: { ...valid.combat.button, extra: 'x' },
			},
		}).expect(201);

		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(saved);
	});

	it('refuses to create without the admin key', async () => {
		const server = t.app.getHttpServer();
		const withoutKey = await request(server)
			.post(PATH)
			.send(valid)
			.expect(401);
		expect(responseBody<Failure>(withoutKey).code).toBe('UNAUTHORIZED');
		await request(server)
			.post(PATH)
			.set('X-Admin-Key', `${adminKey()}x`)
			.send(valid)
			.expect(401);

		await read('en').expect(404);
	});

	it('refuses to update without the admin key', async () => {
		await create(valid).expect(201);
		const patch = { hero: { ...valid.hero, title: 'Changed' } };

		const withoutKey = await request(t.app.getHttpServer())
			.patch(`${PATH}/en`)
			.send(patch)
			.expect(401);
		expect(responseBody<Failure>(withoutKey).code).toBe('UNAUTHORIZED');
		await request(t.app.getHttpServer())
			.patch(`${PATH}/en`)
			.set('X-Admin-Key', 'wrong')
			.send(patch)
			.expect(401);

		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(saved);
	});

	it('answers a repeated create with the saved content', async () => {
		await create(valid).expect(201);
		now = UPDATED_AT;

		const repeated = await create(valid).expect(201);
		expect(responseBody<HomepageContent.Card>(repeated)).toEqual(saved);
		await expect(
			t.app.get(DbService).homepageContent.count(),
		).resolves.toBe(1);
	});

	it('refuses a taken locale or id', async () => {
		await create(valid).expect(201);
		const taken: object[] = [
			{ ...valid, id: OTHER_ID },
			{ ...valid, locale: 'uk' },
			{ ...valid, hero: { ...valid.hero, title: 'Another' } },
		];

		for (const content of taken) {
			const response = await create(content).expect(409);
			expect(responseBody<Failure>(response).code).toBe(
				'HOMEPAGE_CONTENT_ALREADY_EXISTS',
			);
		}
		await expect(
			t.app.get(DbService).homepageContent.count(),
		).resolves.toBe(1);
	});

	it('keeps the languages apart', async () => {
		const ukrainian = homepageContentRequest({
			id: OTHER_ID,
			locale: 'uk',
			hero: { ...valid.hero, title: 'Тестовий заголовок' },
		});
		await create(valid).expect(201);
		await create(ukrainian).expect(201);

		const english = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(english).hero).toEqual(
			valid.hero,
		);
		const response = await read('uk').expect(200);
		expect(responseBody<HomepageContent.Card>(response).hero).toEqual(
			ukrainian.hero,
		);
	});

	it('rejects invalid content', async () => {
		for (const [name, broken] of INVALID) {
			const response = await create({ ...valid, ...broken });
			expect([
				name,
				response.status,
				responseBody<Failure>(response).code,
			]).toEqual([name, 400, 'VALIDATION_FAILED']);
		}
		await expect(
			t.app.get(DbService).homepageContent.count(),
		).resolves.toBe(0);
	});

	it('rejects an invalid update and changes nothing', async () => {
		await create(valid).expect(201);
		const blocks = INVALID.filter(
			([, broken]) =>
				!('id' in broken) &&
				!('locale' in broken) &&
				Object.values(broken).every((value) => value !== undefined),
		);

		for (const [name, broken] of blocks) {
			const response = await update('en', broken);
			expect([name, response.status]).toEqual([name, 400]);
		}
		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(saved);
	});

	it('replaces only the sent blocks', async () => {
		await create(valid).expect(201);
		now = UPDATED_AT;
		const features = [{ icon: 'compass', label: 'Changed' }];

		const updated = await update('en', { features }).expect(200);
		const expected = { ...saved, features, updatedAt: UPDATED_AT };
		expect(responseBody<HomepageContent.Card>(updated)).toEqual(expected);
		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(expected);
	});

	it('refuses an update with an unknown name and saves nothing', async () => {
		await create(valid).expect(201);
		now = UPDATED_AT;
		const hero = { ...valid.hero, title: 'Changed' };
		const button = { ...valid.combat.button, extra: 'x' };
		const unknown: [string, object][] = [
			['abuot', { abuot: valid.about }],
			['abuot', { hero, abuot: valid.about }],
			['id', { hero, id: OTHER_ID }],
			['locale', { hero, locale: 'uk' }],
			['hero.extra', { hero: { ...hero, extra: 'x' } }],
			['products.0.extra', { products: [{ ...product, extra: 'x' }] }],
			['combat.button.extra', { combat: { ...valid.combat, button } }],
		];

		for (const [path, blocks] of unknown) {
			const response = await update('en', blocks);
			const body = responseBody<Failure>(response);
			const name = path.split('.').at(-1);
			expect([path, response.status, body.code]).toEqual([
				path,
				400,
				'VALIDATION_FAILED',
			]);
			expect(JSON.stringify(body.details)).toContain(
				`property ${name} should not exist`,
			);
		}
		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(saved);
	});

	it('refuses an update without blocks', async () => {
		await create(valid).expect(201);
		now = UPDATED_AT;
		const patch = (): request.Test =>
			request(t.app.getHttpServer())
				.patch(`${PATH}/en`)
				.set('X-Admin-Key', adminKey());
		const empty = [
			await update('en', {}),
			await patch(),
			await patch()
				.set('Content-Type', 'text/plain')
				.send(JSON.stringify({ hero: valid.hero })),
		];

		for (const response of empty) {
			expect([
				response.status,
				responseBody<Failure>(response).code,
			]).toEqual([400, 'HOMEPAGE_CONTENT_NO_BLOCKS']);
		}
		const list = await update('en', [{ hero: valid.hero }]).expect(400);
		expect(responseBody<Failure>(list).code).toBe('VALIDATION_FAILED');
		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual(saved);
	});

	it('keeps both blocks of two overlapped updates', async () => {
		await create(valid).expect(201);
		const contents = t.app.get(HomepageContentRepository);
		const hero = { ...valid.hero, title: 'First change' };
		const about = { ...valid.about, title: 'Second change' };

		await runOverlapped(
			t.app.get(DbService),
			t.app.get(Transactions),
			(tx) =>
				contents.replaceBlocks(
					tx,
					'en',
					{ hero },
					new Date(UPDATED_AT),
				),
			(tx) =>
				contents.replaceBlocks(
					tx,
					'en',
					{ about },
					new Date(UPDATED_AT),
				),
		);

		const response = await read('en').expect(200);
		expect(responseBody<HomepageContent.Card>(response)).toEqual({
			...saved,
			hero,
			about,
			updatedAt: UPDATED_AT,
		});
	});

	it('answers 404 for a locale with no content', async () => {
		await create(valid).expect(201);

		const missing = await read('uk').expect(404);
		expect(responseBody<Failure>(missing).code).toBe(
			'HOMEPAGE_CONTENT_NOT_FOUND',
		);
		const response = await update('uk', { hero: valid.hero }).expect(404);
		expect(responseBody<Failure>(response).code).toBe(
			'HOMEPAGE_CONTENT_NOT_FOUND',
		);
	});

	it('rejects an unknown locale in the path', async () => {
		for (const call of [read('de'), update('de', { hero: valid.hero })]) {
			const response = await call.expect(400);
			expect(responseBody<Failure>(response).code).toBe(
				'VALIDATION_FAILED',
			);
		}
	});
});
