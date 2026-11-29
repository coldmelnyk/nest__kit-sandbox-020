import { Global, Module } from '@nestjs/common';
import { Clock, SystemClock } from './clock/clock.ts';
import { ConfigService } from './configs/config.service.ts';
import { DbService } from './db/db.service.ts';
import { Transactions } from './db/transactions.ts';
import { Ids, UuidV7Ids } from './ids/ids.ts';
import { EventLogger } from './logging/event-logger.ts';

@Global()
@Module({
	providers: [
		{ provide: Clock, useClass: SystemClock },
		{ provide: Ids, useClass: UuidV7Ids },
		EventLogger,
		ConfigService,
		DbService,
		Transactions,
	],
	exports: [Clock, Ids, EventLogger, ConfigService, DbService, Transactions],
})
export class SharedModule {}
