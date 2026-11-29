import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.ts';
import { DbService } from './db.service.ts';

export type Tx = Prisma.TransactionClient;

const TIMEOUT_MS = 5_000;

@Injectable()
export class Transactions {
	constructor(private readonly _db: DbService) {}

	run<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
		return this._db.$transaction(work, { timeout: TIMEOUT_MS });
	}
}
