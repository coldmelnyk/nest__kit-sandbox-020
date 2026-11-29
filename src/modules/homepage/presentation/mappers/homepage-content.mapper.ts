import type {
	About,
	Combat,
	Feature,
	Hero,
	HomepageBlocks,
	ProductCard,
} from '../../domain/homepage-content.ts';
import type { HomepageContentCard } from '../../infrastructure/homepage-content.select.ts';
import type { HomepageContent } from '../dto/homepage-content.dto.ts';

// Request objects are class instances with every declared field; the service gets plain data only.
const toHero = ({ title, subtitle, imageUrl }: Hero): Hero => ({
	title,
	subtitle,
	imageUrl,
});

const toProductCard = ({
	name,
	tagline,
	imageUrl,
	linkUrl,
}: ProductCard): ProductCard => ({ name, tagline, imageUrl, linkUrl });

const toCombat = (combat: Combat): Combat => ({
	titleAccent: combat.titleAccent,
	title: combat.title,
	description: combat.description,
	button: { label: combat.button.label, url: combat.button.url },
	videoUrl: combat.videoUrl,
	posterUrl: combat.posterUrl,
});

const toFeature = ({ icon, label }: Feature): Feature => ({ icon, label });

const toAbout = ({ title, titleAccent, paragraphs }: About): About => ({
	title,
	titleAccent,
	paragraphs: [...paragraphs],
});

export const toHomepageBlocks = (
	request: HomepageContent.CreateRequest,
): HomepageBlocks => ({
	hero: toHero(request.hero),
	products: request.products.map((card) => toProductCard(card)),
	combat: toCombat(request.combat),
	features: request.features.map((feature) => toFeature(feature)),
	about: toAbout(request.about),
});

export const toHomepageBlocksPatch = ({
	hero,
	products,
	combat,
	features,
	about,
}: HomepageContent.UpdateRequest): Partial<HomepageBlocks> => ({
	...(hero === undefined ? {} : { hero: toHero(hero) }),
	...(products === undefined
		? {}
		: { products: products.map((card) => toProductCard(card)) }),
	...(combat === undefined ? {} : { combat: toCombat(combat) }),
	...(features === undefined
		? {}
		: { features: features.map((feature) => toFeature(feature)) }),
	...(about === undefined ? {} : { about: toAbout(about) }),
});

export const toHomepageContentCard = (
	content: HomepageContentCard,
): HomepageContent.Card => {
	// The column is written only through the checked requests above.
	const blocks = content.blocks as HomepageBlocks;
	return {
		id: content.id,
		locale: content.locale,
		hero: blocks.hero,
		products: blocks.products,
		combat: blocks.combat,
		features: blocks.features,
		about: blocks.about,
		createdAt: content.createdAt,
		updatedAt: content.updatedAt,
	};
};
