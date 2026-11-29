import { Module } from '@nestjs/common';
import { DemoHomepageContentSeed } from './application/seeds/demo-homepage-content.seed.ts';
import { HomepageContentService } from './application/services/homepage-content.service.ts';
import { PrismaHomepageContentRepository } from './infrastructure/prisma/prisma-homepage-content.repository.ts';
import { HomepageContentRepository } from './ports/homepage-content.repository.ts';
import { HomepageContentsController } from './presentation/homepage-contents.controller.ts';

@Module({
	controllers: [HomepageContentsController],
	providers: [
		HomepageContentService,
		DemoHomepageContentSeed,
		{
			provide: HomepageContentRepository,
			useClass: PrismaHomepageContentRepository,
		},
	],
})
export class HomepageModule {}
