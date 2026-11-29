export const HOMEPAGE_LOCALES = ['en', 'uk'] as const;
export type HomepageLocale = (typeof HOMEPAGE_LOCALES)[number];

export const FEATURE_ICONS = [
	'target',
	'cube',
	'shield',
	'stack',
	'tryzub',
	'armed_forces_cross',
	'ai',
	'compass',
] as const;
export type FeatureIcon = (typeof FEATURE_ICONS)[number];

export type Hero = {
	title: string;
	subtitle: string;
	imageUrl: string;
};

export type ProductCard = {
	name: string;
	tagline: string;
	imageUrl: string;
	linkUrl: string;
};

export type Combat = {
	titleAccent: string;
	title: string;
	description: string;
	button: { label: string; url: string };
	videoUrl: string;
	posterUrl: string;
};

export type Feature = {
	icon: FeatureIcon;
	label: string;
};

export type About = {
	title: string;
	titleAccent: string;
	paragraphs: string[];
};

export type HomepageBlocks = {
	hero: Hero;
	products: ProductCard[];
	combat: Combat;
	features: Feature[];
	about: About;
};
