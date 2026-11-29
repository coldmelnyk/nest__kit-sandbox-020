import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ERROR_STATUSES, ErrorFilter } from '../shared/http/error-filter.ts';
import { SharedModule } from '../shared/shared.module.ts';
import { ERROR_STATUSES_REGISTRY } from './error-statuses.ts';

@Module({
	imports: [SharedModule],
	providers: [
		{ provide: ERROR_STATUSES, useValue: ERROR_STATUSES_REGISTRY },
		{ provide: APP_FILTER, useClass: ErrorFilter },
		{
			provide: APP_PIPE,
			useValue: new ValidationPipe({ whitelist: true, transform: true }),
		},
	],
})
export class AppModule {}
