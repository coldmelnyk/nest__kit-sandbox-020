import type { INestApplication } from '@nestjs/common';
import {
	DocumentBuilder,
	type OpenAPIObject,
	SwaggerModule,
} from '@nestjs/swagger';
import {
	ADMIN_KEY_HEADER,
	ADMIN_KEY_SCHEME,
} from '../shared/http/admin-key.guard.ts';
import { ErrorResponse } from '../shared/http/error-response.ts';

export const buildOpenApi = (app: INestApplication): OpenAPIObject =>
	SwaggerModule.createDocument(
		app,
		new DocumentBuilder()
			.setTitle('kit-sandbox-020')
			.setVersion('1')
			.addApiKey(
				{ type: 'apiKey', in: 'header', name: ADMIN_KEY_HEADER },
				ADMIN_KEY_SCHEME,
			)
			.build(),
		{
			extraModels: [ErrorResponse],
		},
	);
