import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module.ts';
import { SEEDS } from './app/seeds.ts';
import { ConfigService } from './shared/configs/config.service.ts';

const SEED_ENVIRONMENTS = ['dev', 'e2e'];

const seed = async (): Promise<void> => {
	const app = await NestFactory.createApplicationContext(AppModule);
	const { NODE_ENV } = app.get(ConfigService).values;
	if (!SEED_ENVIRONMENTS.includes(NODE_ENV)) {
		console.error(
			JSON.stringify({ event: 'seed.refused', environment: NODE_ENV }),
		);
		await app.close();
		process.exitCode = 1;
		return;
	}
	const names = new Set<string>();
	for (const seedClass of SEEDS) {
		const instance = app.get(seedClass);
		if (names.has(instance.name)) {
			throw new Error(`Two seeds are named ${instance.name}`);
		}
		names.add(instance.name);
		await instance.run();
		console.info(
			JSON.stringify({ event: 'seed.done', name: instance.name }),
		);
	}
	await app.close();
};

void seed();
