const SECRET_FIELD = /password|token|secret/i;

const assertNoSecrets = (value: unknown, path: string): void => {
	if (typeof value !== 'object' || value === null) {
		return;
	}
	Object.entries(value).forEach(([key, inner]) => {
		if (SECRET_FIELD.test(key)) {
			throw new Error(`Response has a secret field ${path}${key}`);
		}
		assertNoSecrets(inner, `${path}${key}.`);
	});
};

export const responseBody = <T>(response: { body: unknown }): T => {
	assertNoSecrets(response.body, '');
	return response.body as T;
};
