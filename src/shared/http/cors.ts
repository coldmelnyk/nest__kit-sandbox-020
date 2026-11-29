import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface.js';
import { ADMIN_KEY_HEADER } from './admin-key.guard.ts';

const REQUEST_ID_HEADER = 'X-Request-Id';
const METHODS = ['GET', 'HEAD', 'POST', 'PATCH'];

// An empty list lets no site in: the browser gets no Access-Control-Allow-Origin.
export const corsOptions = (origins: string[]): CorsOptions => ({
	origin: origins,
	methods: METHODS,
	allowedHeaders: ['Content-Type', ADMIN_KEY_HEADER, REQUEST_ID_HEADER],
	exposedHeaders: [REQUEST_ID_HEADER],
});
