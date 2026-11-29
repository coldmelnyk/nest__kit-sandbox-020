import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '../shared/configs/config.service.ts';
import { corsOptions } from '../shared/http/cors.ts';

// Runs before init, so CORS headers also reach the answers of the body parser.
export const setupApp = (app: INestApplication): void => {
	const { CORS_ALLOWED_ORIGINS } = app.get(ConfigService).values;
	app.enableCors(corsOptions(CORS_ALLOWED_ORIGINS));
};
