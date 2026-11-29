export const defineFactory =
	<T extends object>(defaults: () => T): ((overrides?: Partial<T>) => T) =>
	(overrides = {}) => ({ ...defaults(), ...overrides });
