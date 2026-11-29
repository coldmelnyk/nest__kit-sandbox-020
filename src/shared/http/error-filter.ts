import {
	type ArgumentsHost,
	Catch,
	type ExceptionFilter,
	HttpException,
	HttpStatus,
	Inject,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Ids } from '../ids/ids.ts';
import { EventLogger } from '../logging/event-logger.ts';
import { isDomainError } from './domain-error.ts';
import type { ErrorResponse } from './error-response.ts';

export const ERROR_STATUSES = Symbol('ERROR_STATUSES');

const VALIDATION_FAILED = 'VALIDATION_FAILED';
const INTERNAL_ERROR = 'INTERNAL_ERROR';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const statusName = (status: number): string => HttpStatus[status] ?? 'ERROR';

@Catch()
export class ErrorFilter implements ExceptionFilter {
	constructor(
		@Inject(ERROR_STATUSES)
		private readonly _statuses: Record<string, number>,
		private readonly _events: EventLogger,
		private readonly _ids: Ids,
	) {}

	catch(error: unknown, host: ArgumentsHost): void {
		const http = host.switchToHttp();
		const request = http.getRequest<Request>();
		const response = http.getResponse<Response>();
		const header = request.headers['x-request-id'];
		const requestId =
			typeof header === 'string' && UUID.test(header)
				? header
				: this._ids.next();
		const { status, body } = this.toResponse(error, requestId);
		if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
			this._events.write('http.internal_error', {
				requestId,
				error: error instanceof Error ? error.name : 'unknown',
			});
		}
		response.status(status).setHeader('X-Request-Id', requestId).json(body);
	}

	private toResponse(
		error: unknown,
		requestId: string,
	): { status: number; body: ErrorResponse } {
		if (isDomainError(error) && this._statuses[error.code] !== undefined) {
			return {
				status: this._statuses[error.code],
				body: {
					code: error.code,
					message: error.message,
					details: error.details,
					requestId,
				},
			};
		}
		if (error instanceof HttpException) {
			const status = error.getStatus();
			const payload = error.getResponse();
			if (
				status === HttpStatus.BAD_REQUEST &&
				typeof payload === 'object' &&
				'message' in payload &&
				Array.isArray(payload.message)
			) {
				return {
					status,
					body: {
						code: VALIDATION_FAILED,
						message: 'Validation failed',
						details: { fields: payload.message },
						requestId,
					},
				};
			}
			return {
				status,
				body: {
					code: statusName(status),
					message: error.message,
					requestId,
				},
			};
		}
		return {
			status: HttpStatus.INTERNAL_SERVER_ERROR,
			body: {
				code: INTERNAL_ERROR,
				message: 'Internal error',
				requestId,
			},
		};
	}
}
