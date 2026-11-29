import type { HomepageBlocks } from '../../domain/homepage-content.ts';
import type { NewHomepageContent } from '../services/homepage-content.service.ts';

const FILES = 'https://example.com/microwar/home';

// Files and links shared by both languages; the addresses are made up.
const IMAGES = {
	hero: `${FILES}/hero.jpg`,
	rangermobile: `${FILES}/rangermobile.png`,
	beezooka: `${FILES}/beezooka.png`,
	video: `${FILES}/combat.mp4`,
	poster: `${FILES}/combat.jpg`,
};

const ENGLISH: HomepageBlocks = {
	hero: {
		title: 'Small Robots. Big impact.',
		subtitle:
			'Unmanned systems for real missions. Built for the front line.',
		imageUrl: IMAGES.hero,
	},
	products: [
		{
			name: 'Rangermobile',
			tagline: 'Compact. Modular. Reliable.',
			imageUrl: IMAGES.rangermobile,
			linkUrl: '/products/rangermobile',
		},
		{
			name: 'Beezooka',
			tagline: 'The Grenade Launcher, Reinvented',
			imageUrl: IMAGES.beezooka,
			linkUrl: '/products/beezooka',
		},
	],
	combat: {
		titleAccent: 'Proven in combat.',
		title: 'Not in a lab.',
		description:
			'Every Microwar ground robot and drone in this footage is doing real work on the front line: carrying, scouting, striking. What you see is not a demo. It’s how our systems perform when it matters most.',
		button: { label: 'Contact', url: '/contact' },
		videoUrl: IMAGES.video,
		posterUrl: IMAGES.poster,
	},
	features: [
		{ icon: 'target', label: 'Field proven designs' },
		{ icon: 'cube', label: 'Built for real conditions' },
		{ icon: 'shield', label: 'Simple to operate' },
		{ icon: 'stack', label: 'Modular and scalable' },
		{ icon: 'tryzub', label: 'Combat proven' },
		{
			icon: 'armed_forces_cross',
			label: 'Supplier to the Armed Forces of Ukraine',
		},
		{ icon: 'ai', label: 'Modular and scalable' },
		{ icon: 'compass', label: 'GNSS-denied navigation' },
	],
	about: {
		title: 'About',
		titleAccent: 'Microwar',
		paragraphs: [
			'Microwar is a Ukrainian defense technology company and a supplier to the Armed Forces of Ukraine. We design and build small unmanned ground vehicles and drones for missions where the cost of error is measured in lives.',
			'Our systems are born on the front line. Every product is developed alongside the operators who use it, tested in active combat, and refined with each deployment. This is how we turn battlefield experience into technology that works the first time, every time.',
		],
	},
};

const UKRAINIAN: HomepageBlocks = {
	hero: {
		title: 'Малі роботи. Великий вплив.',
		subtitle:
			'Безпілотні системи для реальних місій. Створені для передової.',
		imageUrl: IMAGES.hero,
	},
	products: [
		{
			name: 'Rangermobile',
			tagline: 'Компактний. Модульний. Надійний.',
			imageUrl: IMAGES.rangermobile,
			linkUrl: '/products/rangermobile',
		},
		{
			name: 'Beezooka',
			tagline: 'Гранатомет, переосмислений',
			imageUrl: IMAGES.beezooka,
			linkUrl: '/products/beezooka',
		},
	],
	combat: {
		titleAccent: 'Перевірено боєм.',
		title: 'Не в лабораторії.',
		description:
			'Кожен наземний робот і дрон Microwar у цьому відео виконує справжню роботу на передовій: перевозить, розвідує, уражає. Це не демонстрація. Так наші системи працюють тоді, коли це найважливіше.',
		button: { label: 'Звʼязатися', url: '/contact' },
		videoUrl: IMAGES.video,
		posterUrl: IMAGES.poster,
	},
	features: [
		{ icon: 'target', label: 'Перевірені в полі конструкції' },
		{ icon: 'cube', label: 'Для реальних умов' },
		{ icon: 'shield', label: 'Прості в керуванні' },
		{ icon: 'stack', label: 'Модульні та масштабовані' },
		{ icon: 'tryzub', label: 'Перевірено в бою' },
		{
			icon: 'armed_forces_cross',
			label: 'Постачальник Збройних Сил України',
		},
		{ icon: 'ai', label: 'Модульні та масштабовані' },
		{ icon: 'compass', label: 'Навігація без GNSS' },
	],
	about: {
		title: 'Про',
		titleAccent: 'Microwar',
		paragraphs: [
			'Microwar — українська оборонно-технологічна компанія та постачальник Збройних Сил України. Ми проєктуємо й виготовляємо малі безпілотні наземні апарати та дрони для місій, де ціна помилки вимірюється життями.',
			'Наші системи народжуються на передовій. Кожен продукт ми розробляємо разом з операторами, які ним користуються, випробовуємо в бою та вдосконалюємо після кожного застосування. Так бойовий досвід стає технологією, що працює з першого разу й щоразу.',
		],
	},
};

export const DEMO_HOMEPAGE_CONTENTS: readonly NewHomepageContent[] = [
	{
		id: '0193a4b2-0000-7000-8000-000000000001',
		locale: 'en',
		blocks: ENGLISH,
	},
	{
		id: '0193a4b2-0000-7000-8000-000000000002',
		locale: 'uk',
		blocks: UKRAINIAN,
	},
];
