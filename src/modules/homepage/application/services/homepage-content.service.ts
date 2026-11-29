import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/clock/clock.ts';
import { DbService } from '../../../../shared/db/db.service.ts';
import { Transactions } from '../../../../shared/db/transactions.ts';
import { isUniqueViolation } from '../../../../shared/db/unique-violation.ts';
import { EventLogger } from '../../../../shared/logging/event-logger.ts';
import type {
	HomepageBlocks,
	HomepageLocale,
} from '../../domain/homepage-content.ts';
import { HomepageError } from '../../domain/homepage.errors.ts';
import {
	HOMEPAGE_CONTENT_CARD_SELECT,
	type HomepageContentCard,
} from '../../infrastructure/homepage-content.select.ts';
import { HomepageContentRepository } from '../../ports/homepage-content.repository.ts';

export type NewHomepageContent = {
	id: string;
	locale: HomepageLocale;
	blocks: HomepageBlocks;
};

@Injectable()
export class HomepageContentService {
	constructor(
		private readonly _db: DbService,
		private readonly _transactions: Transactions,
		private readonly _contents: HomepageContentRepository,
		private readonly _clock: Clock,
		private readonly _events: EventLogger,
	) {}

	async exists(locale: HomepageLocale): Promise<boolean> {
		return (await this.find(locale)) !== null;
	}

	async read(locale: HomepageLocale): Promise<HomepageContentCard> {
		const content = await this.find(locale);
		if (content === null) {
			throw this.notFound(locale);
		}
		return content;
	}

	async create(input: NewHomepageContent): Promise<HomepageContentCard> {
		const now = this._clock.now();
		try {
			const created = await this._db.homepageContent.create({
				data: { ...input, createdAt: now, updatedAt: now },
				select: HOMEPAGE_CONTENT_CARD_SELECT,
			});
			this._events.write('homepage.content_created', {
				contentId: created.id,
				locale: created.locale,
			});
			return created;
		} catch (error) {
			if (!isUniqueViolation(error)) {
				throw error;
			}
			return this.repeatOf(input);
		}
	}

	async update(
		locale: HomepageLocale,
		blocks: Partial<HomepageBlocks>,
	): Promise<HomepageContentCard> {
		if (Object.keys(blocks).length === 0) {
			throw new HomepageError(
				'HOMEPAGE_CONTENT_NO_BLOCKS',
				'An update needs at least one block',
			);
		}
		const updated = await this._transactions.run(async (tx) => {
			const isSaved = await this._contents.replaceBlocks(
				tx,
				locale,
				blocks,
				this._clock.now(),
			);
			return isSaved
				? tx.homepageContent.findUnique({
						where: { locale },
						select: HOMEPAGE_CONTENT_CARD_SELECT,
					})
				: null;
		});
		if (updated === null) {
			throw this.notFound(locale);
		}
		this._events.write('homepage.content_updated', {
			contentId: updated.id,
			locale,
		});
		return updated;
	}

	private find(locale: HomepageLocale): Promise<HomepageContentCard | null> {
		return this._db.homepageContent.findUnique({
			where: { locale },
			select: HOMEPAGE_CONTENT_CARD_SELECT,
		});
	}

	private async repeatOf(
		input: NewHomepageContent,
	): Promise<HomepageContentCard> {
		const saved = await this._db.homepageContent.findUnique({
			where: { id: input.id },
			select: HOMEPAGE_CONTENT_CARD_SELECT,
		});
		if (
			saved !== null &&
			saved.locale === input.locale &&
			isDeepStrictEqual(saved.blocks, input.blocks)
		) {
			return saved;
		}
		throw new HomepageError(
			'HOMEPAGE_CONTENT_ALREADY_EXISTS',
			'Homepage content with this id or locale already exists',
			{ contentId: input.id, locale: input.locale },
		);
	}

	private notFound(locale: HomepageLocale): HomepageError {
		return new HomepageError(
			'HOMEPAGE_CONTENT_NOT_FOUND',
			'Homepage content is not saved for this locale',
			{ locale },
		);
	}
}
