import { Injectable } from '@nestjs/common';
import { DevSeed } from '../../../../shared/seeding/dev-seed.ts';
import { HomepageContentService } from '../services/homepage-content.service.ts';
import { DEMO_HOMEPAGE_CONTENTS } from './demo-homepage-contents.ts';

@Injectable()
export class DemoHomepageContentSeed extends DevSeed {
	readonly name = 'homepage.demo_content';

	constructor(private readonly _contents: HomepageContentService) {
		super();
	}

	async run(): Promise<void> {
		for (const content of DEMO_HOMEPAGE_CONTENTS) {
			// Content edited on the stand stays as it is.
			if (!(await this._contents.exists(content.locale))) {
				await this._contents.create(content);
			}
		}
	}
}
