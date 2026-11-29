import {
	createParamDecorator,
	type ExecutionContext,
	ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';

// The global pipe leaves a custom decorator alone, so unknown names are still there to be refused.
const RawBody = createParamDecorator(
	(_data: unknown, context: ExecutionContext): unknown =>
		context.switchToHttp().getRequest<Request>().body,
);

const STRICT_VALIDATION = new ValidationPipe({
	whitelist: true,
	forbidNonWhitelisted: true,
	transform: true,
	validateCustomDecorators: true,
});

export const StrictBody = (): ParameterDecorator => RawBody(STRICT_VALIDATION);
