import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { HomepageModule } from '../modules/homepage/index.ts';
import { AdminKeyGuard } from '../shared/http/admin-key.guard.ts';
import { ERROR_STATUSES, ErrorFilter } from '../shared/http/error-filter.ts';
import { SharedModule } from '../shared/shared.module.ts';
import { ERROR_STATUSES_REGISTRY } from './error-statuses.ts';

@Module({
	imports: [SharedModule, HomepageModule],
	providers: [
		{ provide: ERROR_STATUSES, useValue: ERROR_STATUSES_REGISTRY },
		{ provide: APP_FILTER, useClass: ErrorFilter },
		{ provide: APP_GUARD, useClass: AdminKeyGuard },
		{
			provide: APP_PIPE,
			useValue: new ValidationPipe({ whitelist: true, transform: true }),
		},
	],
})
export class AppModule {}
