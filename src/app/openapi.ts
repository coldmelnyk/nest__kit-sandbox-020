import type { INestApplication } from '@nestjs/common';
import {
	DocumentBuilder,
	type OpenAPIObject,
	SwaggerModule,
} from '@nestjs/swagger';
import { ErrorResponse } from '../shared/http/error-response.ts';

export const buildOpenApi = (app: INestApplication): OpenAPIObject =>
	SwaggerModule.createDocument(
		app,
		new DocumentBuilder()
			.setTitle('kit-sandbox-020')
			.setVersion('1')
			.build(),
		{
			extraModels: [ErrorResponse],
		},
	);
