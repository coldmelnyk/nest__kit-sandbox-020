import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC emits the decorator metadata that Nest injection by class needs; the default transform does not.
const CONFIG = defineConfig({
	plugins: [swc.vite({ module: { type: 'es6' } })],
	test: {
		include: ['test/unit/**/*.spec.ts'],
	},
});

export default CONFIG;
