import type { Prisma } from '../../../generated/prisma/client.ts';

export const HOMEPAGE_CONTENT_CARD_SELECT = {
	id: true,
	locale: true,
	blocks: true,
	createdAt: true,
	updatedAt: true,
} satisfies Prisma.HomepageContentSelect;

export type HomepageContentCard = Prisma.HomepageContentGetPayload<{
	select: typeof HOMEPAGE_CONTENT_CARD_SELECT;
}>;
