import {
	Injectable,
	type OnModuleDestroy,
	type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { ConfigService } from '../configs/config.service.ts';

const UTC_SESSION = '-c timezone=UTC';

const withUtcSession = (url: string): string => {
	const parsed = new URL(url);
	const options = parsed.searchParams.get('options');
	parsed.searchParams.set(
		'options',
		options === null ? UTC_SESSION : `${options} ${UTC_SESSION}`,
	);
	return parsed.toString();
};

@Injectable()
export class DbService
	extends PrismaClient
	implements OnModuleInit, OnModuleDestroy
{
	constructor(config: ConfigService) {
		super({
			adapter: new PrismaPg({
				connectionString: withUtcSession(config.values.DATABASE_URL),
			}),
		});
	}

	async onModuleInit(): Promise<void> {
		const [session] = await this.$queryRaw<
			{ TimeZone: string }[]
		>`SHOW TIME ZONE`;
		if (session?.TimeZone !== 'UTC') {
			throw new Error('The database session is not in UTC');
		}
	}

	async onModuleDestroy(): Promise<void> {
		await this.$disconnect();
	}
}
