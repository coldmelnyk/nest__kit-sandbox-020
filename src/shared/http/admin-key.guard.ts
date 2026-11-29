import { createHash, timingSafeEqual } from 'node:crypto';
import {
	type CanActivate,
	type ExecutionContext,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ConfigService } from '../configs/config.service.ts';
import { PUBLIC_ROUTE } from './public.ts';

export const ADMIN_KEY_SCHEME = 'adminKey';
export const ADMIN_KEY_HEADER = 'x-admin-key';

const digest = (value: string): Buffer =>
	createHash('sha256').update(value).digest();

// Digests have one length, so the comparison time tells nothing about the key.
const isSameSecret = (given: string, expected: string): boolean =>
	timingSafeEqual(digest(given), digest(expected));

@Injectable()
export class AdminKeyGuard implements CanActivate {
	constructor(
		private readonly _reflector: Reflector,
		private readonly _config: ConfigService,
	) {}

	canActivate(context: ExecutionContext): boolean {
		const isPublic = this._reflector.getAllAndOverride<boolean | undefined>(
			PUBLIC_ROUTE,
			[context.getHandler(), context.getClass()],
		);
		if (isPublic === true) {
			return true;
		}
		const key = context.switchToHttp().getRequest<Request>().headers[
			ADMIN_KEY_HEADER
		];
		if (
			typeof key !== 'string' ||
			!isSameSecret(key, this._config.values.ADMIN_API_KEY)
		) {
			throw new UnauthorizedException();
		}
		return true;
	}
}
