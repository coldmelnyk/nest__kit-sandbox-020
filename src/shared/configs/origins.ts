const WEB_PROTOCOLS = ['http:', 'https:'];

export const toList = (value: unknown): unknown =>
	typeof value === 'string'
		? value
				.split(',')
				.map((item) => item.trim())
				.filter((item) => item !== '')
		: value;

// Browsers send the Origin header in exactly this form, so any other spelling would never match.
export const isWebOrigin = (value: unknown): boolean => {
	if (typeof value !== 'string' || value.includes('*')) {
		return false;
	}
	const url = URL.parse(value);
	return (
		url !== null &&
		WEB_PROTOCOLS.includes(url.protocol) &&
		url.origin === value
	);
};
