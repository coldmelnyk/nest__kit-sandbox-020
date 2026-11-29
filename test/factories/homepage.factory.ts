import type {
	HomepageBlocks,
	HomepageLocale,
} from '../../src/modules/homepage/domain/homepage-content.ts';
import { defineFactory } from './define-factory.ts';

const FILES = 'https://example.com/test';

type CreateRequest = { id: string; locale: HomepageLocale } & HomepageBlocks;

export const homepageContentRequest = defineFactory<CreateRequest>(() => ({
	id: '0193a4b2-1111-7000-8000-000000000001',
	locale: 'en',
	hero: {
		title: 'Test title',
		subtitle: 'Test subtitle',
		imageUrl: `${FILES}/hero.jpg`,
	},
	products: [
		{
			name: 'Test product',
			tagline: 'Test tagline',
			imageUrl: '/images/product.png',
			linkUrl: '/products/test',
		},
	],
	combat: {
		titleAccent: 'Test accent.',
		title: 'Test combat.',
		description: 'Test description',
		button: { label: 'Test button', url: '/contact' },
		videoUrl: `${FILES}/video.mp4`,
		posterUrl: `${FILES}/poster.jpg`,
	},
	features: [{ icon: 'target', label: 'Test feature' }],
	about: {
		title: 'About',
		titleAccent: 'Test',
		paragraphs: ['First test paragraph', 'Second test paragraph 🚀'],
	},
}));
