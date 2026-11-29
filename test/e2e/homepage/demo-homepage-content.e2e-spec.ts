import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DemoHomepageContentSeed } from '../../../src/modules/homepage/index.ts';
import { HomepageContent } from '../../../src/modules/homepage/presentation/dto/homepage-content.dto.ts';
import { DbService } from '../../../src/shared/db/db.service.ts';
import { responseBody } from '../../utils/response-body.ts';
import { useTestApp } from '../../utils/use-test-app.ts';

describe('homepage demo content seed', () => {
	const t = useTestApp();

	it('saves valid content for both locales once', async () => {
		const seed = t.app.get(DemoHomepageContentSeed);
		await seed.run();
		await seed.run();

		await expect(
			t.app.get(DbService).homepageContent.count(),
		).resolves.toBe(2);
		for (const locale of ['en', 'uk']) {
			const response = await request(t.app.getHttpServer())
				.get(`/homepage-contents/${locale}`)
				.expect(200);
			const content = plainToInstance(
				HomepageContent.CreateRequest,
				responseBody<HomepageContent.Card>(response),
			);
			expect(validateSync(content)).toEqual([]);
		}
	});
});
