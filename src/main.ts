import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app/app.module.ts';
import { setupApp } from './app/app.setup.ts';
import { buildOpenApi } from './app/openapi.ts';
import { ConfigService } from './shared/configs/config.service.ts';

const bootstrap = async (): Promise<void> => {
	const app = await NestFactory.create(AppModule);
	setupApp(app);
	SwaggerModule.setup('docs', app, buildOpenApi(app));
	const { PORT } = app.get(ConfigService).values;
	await app.listen(PORT);
	console.info(JSON.stringify({ event: 'app.started', port: PORT }));
};

void bootstrap();
