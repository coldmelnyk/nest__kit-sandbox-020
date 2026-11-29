import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll } from 'vitest';
import { AppModule } from '../../src/app/app.module.ts';
import { DbService } from '../../src/shared/db/db.service.ts';
import { cleanDatabase } from './clean-database.ts';

export type TestApp = { app: INestApplication };

export const useTestApp = (): TestApp => {
	const holder = {} as TestApp;
	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();
		holder.app = moduleRef.createNestApplication();
		await holder.app.init();
		await cleanDatabase(holder.app.get(DbService));
	});
	afterAll(async () => {
		if ('app' in holder) {
			await holder.app.close();
		}
	});
	return holder;
};
