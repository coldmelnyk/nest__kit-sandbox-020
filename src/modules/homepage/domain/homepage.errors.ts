export type HomepageRejection =
	| 'HOMEPAGE_CONTENT_NOT_FOUND'
	| 'HOMEPAGE_CONTENT_ALREADY_EXISTS'
	| 'HOMEPAGE_CONTENT_NO_BLOCKS';

export class HomepageError extends Error {
	constructor(
		readonly code: HomepageRejection,
		message: string,
		readonly details?: Record<string, unknown>,
	) {
		super(message);
		this.name = 'HomepageError';
	}
}
