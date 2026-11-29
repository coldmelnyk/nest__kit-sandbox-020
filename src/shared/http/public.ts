import { type CustomDecorator, SetMetadata } from '@nestjs/common';

export const PUBLIC_ROUTE = Symbol('PUBLIC_ROUTE');

export const Public = (): CustomDecorator<symbol> =>
	SetMetadata(PUBLIC_ROUTE, true);
