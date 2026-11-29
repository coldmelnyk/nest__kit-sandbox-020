import type { HomepageRejection } from '../domain/homepage.errors.ts';

export const HOMEPAGE_ERROR_STATUSES = {
	HOMEPAGE_CONTENT_NOT_FOUND: 404,
	HOMEPAGE_CONTENT_ALREADY_EXISTS: 409,
} satisfies Record<HomepageRejection, number>;
