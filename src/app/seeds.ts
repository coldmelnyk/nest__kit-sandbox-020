import type { DevSeed } from '../shared/seeding/dev-seed.ts';

export const SEEDS: (abstract new (...args: never[]) => DevSeed)[] = [];
