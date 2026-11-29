import { DemoHomepageContentSeed } from '../modules/homepage/index.ts';
import type { DevSeed } from '../shared/seeding/dev-seed.ts';

export const SEEDS: (abstract new (...args: never[]) => DevSeed)[] = [
	DemoHomepageContentSeed,
];
