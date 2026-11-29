import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { afterAll, beforeAll } from 'vitest';
import { AppModule } from '../../src/app/app.module.ts';
import { setupApp } from '../../src/app/app.setup.ts';
import { DbService } from '../../src/shared/db/db.service.ts';
import { cleanDatabase } from './clean-database.ts';

export type TestApp = { app: INestApplication };

export const useTestApp = (
	override: (builder: TestingModuleBuilder) => TestingModuleBuilder = (
		builder,
	) => builder,
): TestApp => {
	const holder = {} as TestApp;
	beforeAll(async () => {
		const moduleRef = await override(
			Test.createTestingModule({ imports: [AppModule] }),
		).compile();
		holder.app = moduleRef.createNestApplication();
		setupApp(holder.app);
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
