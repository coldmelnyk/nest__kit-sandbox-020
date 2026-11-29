import { Injectable } from '@nestjs/common';
import { type $Enums, Prisma } from '../../../../generated/prisma/client.ts';
import type { Tx } from '../../../../shared/db/transactions.ts';
import type {
	HomepageBlocks,
	HomepageLocale,
} from '../../domain/homepage-content.ts';
import { HomepageContentRepository } from '../../ports/homepage-content.repository.ts';

true satisfies [HomepageLocale] extends [$Enums.HomepageLocale]
	? [$Enums.HomepageLocale] extends [HomepageLocale]
		? true
		: false
	: false;

// One statement merges the sent blocks, so two overlapping updates of different blocks both survive.
const replaceBlocksStatement = (
	locale: HomepageLocale,
	blocks: Partial<HomepageBlocks>,
	now: Date,
): Prisma.Sql => Prisma.sql`
	UPDATE homepage.homepage_contents
	SET blocks = blocks || ${JSON.stringify(blocks)}::jsonb, updated_at = ${now}
	WHERE locale = ${locale}::homepage.homepage_locale`;

@Injectable()
export class PrismaHomepageContentRepository extends HomepageContentRepository {
	async replaceBlocks(
		tx: Tx,
		locale: HomepageLocale,
		blocks: Partial<HomepageBlocks>,
		now: Date,
	): Promise<boolean> {
		const updated = await tx.$executeRaw(
			replaceBlocksStatement(locale, blocks, now),
		);
		return updated > 0;
	}
}
