import { setTimeout } from 'node:timers/promises';
import type { DbService } from '../../src/shared/db/db.service.ts';
import type { Transactions, Tx } from '../../src/shared/db/transactions.ts';

const POLL_INTERVAL_MS = 20;
const MAX_POLLS = 150;

const waitForBlockedSession = async (db: DbService): Promise<void> => {
	for (let poll = 0; poll < MAX_POLLS; poll += 1) {
		const [blocked] = await db.$queryRaw<{ count: number }[]>`
			SELECT count(*)::int AS count
			FROM pg_stat_activity
			WHERE datname = current_database() AND wait_event_type = 'Lock'`;
		if (blocked !== undefined && blocked.count > 0) {
			return;
		}
		await setTimeout(POLL_INTERVAL_MS);
	}
	throw new Error('The second transaction never waited for a lock');
};

// The first transaction stays open until the second one waits for its lock.
export const runOverlapped = async (
	db: DbService,
	transactions: Transactions,
	first: (tx: Tx) => Promise<unknown>,
	second: (tx: Tx) => Promise<unknown>,
): Promise<void> => {
	const started = await transactions.run(async (tx) => {
		await first(tx);
		const pending = transactions.run(second);
		await waitForBlockedSession(db);
		return { pending };
	});
	await started.pending;
};
