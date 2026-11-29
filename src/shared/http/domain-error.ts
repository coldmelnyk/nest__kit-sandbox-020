export type DomainErrorShape = {
	code: string;
	message: string;
	details?: Record<string, unknown>;
};

export const isDomainError = (
	error: unknown,
): error is Error & DomainErrorShape =>
	error instanceof Error && 'code' in error && typeof error.code === 'string';
