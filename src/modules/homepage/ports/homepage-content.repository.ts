import type { Tx } from '../../../shared/db/transactions.ts';
import type {
	HomepageBlocks,
	HomepageLocale,
} from '../domain/homepage-content.ts';

export abstract class HomepageContentRepository {
	// Answers false when nothing is saved for the locale.
	abstract replaceBlocks(
		tx: Tx,
		locale: HomepageLocale,
		blocks: Partial<HomepageBlocks>,
		now: Date,
	): Promise<boolean>;
}
