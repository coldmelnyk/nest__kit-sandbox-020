import { defineConfig } from 'prisma/config';

const UTC_SESSION = '-c timezone=UTC';

const inUtc = (url: string | undefined): string | undefined => {
	if (url === undefined) {
		return undefined;
	}
	const parsed = new URL(url);
	const options = parsed.searchParams.get('options');
	parsed.searchParams.set('options', options === null ? UTC_SESSION : `${options} ${UTC_SESSION}`);
	return parsed.toString();
};

const CONFIG = defineConfig({
	schema: 'prisma/schema',
	migrations: { path: 'prisma/migrations' },
	datasource: {
		url: inUtc(process.env['DATABASE_URL']),
		shadowDatabaseUrl: inUtc(process.env['SHADOW_DATABASE_URL']),
	},
});

export default CONFIG;
