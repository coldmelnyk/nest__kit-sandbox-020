import { HOMEPAGE_ERROR_STATUSES } from '../modules/homepage/index.ts';

export const ERROR_STATUSES_REGISTRY = {
	...HOMEPAGE_ERROR_STATUSES,
} satisfies Record<string, number>;
