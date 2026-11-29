import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	ArrayMaxSize,
	ArrayMinSize,
	IsArray,
	IsIn,
	IsObject,
	IsString,
	IsUUID,
	Matches,
	MaxLength,
	NotContains,
	ValidateIf,
	ValidateNested,
} from 'class-validator';
import {
	FEATURE_ICONS,
	type FeatureIcon,
	HOMEPAGE_LOCALES,
	type HomepageLocale,
} from '../../domain/homepage-content.ts';

const MAX_LABEL_LENGTH = 60;
const MAX_TITLE_LENGTH = 120;
const MAX_SUBTITLE_LENGTH = 200;
const MAX_TEXT_LENGTH = 2_000;
const MAX_URL_LENGTH = 2_048;
const MAX_PRODUCT_CARDS = 4;
const MAX_FEATURES = 12;
const MAX_PARAGRAPHS = 4;

const NOT_BLANK = /\S/;
// PostgreSQL stores neither a NUL character nor half of a surrogate pair in jsonb.
const NUL = '\u0000';
const NO_LONE_SURROGATE = /^\P{Surrogate}*$/u;
// https://host/… or a path from the site root; //host and /\host would leave the site.
const SITE_URL =
	/^(?:https:\/\/[^\s\\/?#]+(?:[/?#][^\s\\]*)?|\/(?!\/)[^\s\\]*)$/;

const isSent = (_object: unknown, value: unknown): boolean =>
	value !== undefined;

const storableString = (
	maxLength: number,
	options: { each: boolean },
): PropertyDecorator =>
	applyDecorators(
		IsString(options),
		MaxLength(maxLength, options),
		NotContains(NUL, options),
		Matches(NO_LONE_SURROGATE, options),
	);

const TextField = (maxLength: number, example: string): PropertyDecorator =>
	applyDecorators(
		ApiProperty({ example, maxLength }),
		storableString(maxLength, { each: false }),
		Matches(NOT_BLANK),
	);

const UrlField = (example: string): PropertyDecorator =>
	applyDecorators(
		ApiProperty({ example, maxLength: MAX_URL_LENGTH }),
		storableString(MAX_URL_LENGTH, { each: false }),
		Matches(SITE_URL),
	);

export namespace HomepageContent {
	@ApiSchema({ name: 'HomepageContent-Hero' })
	export class Hero {
		@TextField(MAX_TITLE_LENGTH, 'Small Robots. Big impact.')
		title: string;

		@TextField(
			MAX_SUBTITLE_LENGTH,
			'Unmanned systems for real missions. Built for the front line.',
		)
		subtitle: string;

		@UrlField('https://cdn.example.com/home/hero.jpg')
		imageUrl: string;
	}

	@ApiSchema({ name: 'HomepageContent-ProductCard' })
	export class ProductCard {
		@TextField(MAX_TITLE_LENGTH, 'Rangermobile')
		name: string;

		@TextField(MAX_SUBTITLE_LENGTH, 'Compact. Modular. Reliable.')
		tagline: string;

		@UrlField('https://cdn.example.com/home/rangermobile.png')
		imageUrl: string;

		@UrlField('/products/rangermobile')
		linkUrl: string;
	}

	@ApiSchema({ name: 'HomepageContent-Button' })
	export class Button {
		@TextField(MAX_LABEL_LENGTH, 'Contact')
		label: string;

		@UrlField('/contact')
		url: string;
	}

	@ApiSchema({ name: 'HomepageContent-Combat' })
	export class Combat {
		@TextField(MAX_TITLE_LENGTH, 'Proven in combat.')
		titleAccent: string;

		@TextField(MAX_TITLE_LENGTH, 'Not in a lab.')
		title: string;

		@TextField(
			MAX_TEXT_LENGTH,
			'What you see is not a demo. It is how our systems perform when it matters most.',
		)
		description: string;

		@ApiProperty({ type: Button })
		@IsObject()
		@ValidateNested()
		@Type(() => Button)
		button: Button;

		@UrlField('https://cdn.example.com/home/combat.mp4')
		videoUrl: string;

		@UrlField('https://cdn.example.com/home/combat.jpg')
		posterUrl: string;
	}

	@ApiSchema({ name: 'HomepageContent-Feature' })
	export class Feature {
		@ApiProperty({ enum: FEATURE_ICONS, example: 'target' })
		@IsIn(FEATURE_ICONS)
		icon: FeatureIcon;

		@TextField(MAX_LABEL_LENGTH, 'Field proven designs')
		label: string;
	}

	@ApiSchema({ name: 'HomepageContent-About' })
	export class About {
		@TextField(MAX_TITLE_LENGTH, 'About')
		title: string;

		@TextField(MAX_TITLE_LENGTH, 'Microwar')
		titleAccent: string;

		@ApiProperty({
			type: [String],
			minItems: 1,
			maxItems: MAX_PARAGRAPHS,
			example: ['Microwar is a Ukrainian defense technology company.'],
		})
		@IsArray()
		@ArrayMinSize(1)
		@ArrayMaxSize(MAX_PARAGRAPHS)
		@storableString(MAX_TEXT_LENGTH, { each: true })
		@Matches(NOT_BLANK, { each: true })
		paragraphs: string[];
	}

	@ApiSchema({ name: 'HomepageContent-CreateRequest' })
	export class CreateRequest {
		@ApiProperty({ example: '0193a4b2-5c6d-7e8f-9a0b-1c2d3e4f5a6b' })
		@IsUUID()
		id: string;

		@ApiProperty({ enum: HOMEPAGE_LOCALES, example: 'en' })
		@IsIn(HOMEPAGE_LOCALES)
		locale: HomepageLocale;

		@ApiProperty({ type: Hero })
		@IsObject()
		@ValidateNested()
		@Type(() => Hero)
		hero: Hero;

		@ApiProperty({
			type: [ProductCard],
			minItems: 1,
			maxItems: MAX_PRODUCT_CARDS,
		})
		@IsArray()
		@ArrayMinSize(1)
		@ArrayMaxSize(MAX_PRODUCT_CARDS)
		@IsObject({ each: true })
		@ValidateNested({ each: true })
		@Type(() => ProductCard)
		products: ProductCard[];

		@ApiProperty({ type: Combat })
		@IsObject()
		@ValidateNested()
		@Type(() => Combat)
		combat: Combat;

		@ApiProperty({
			type: [Feature],
			minItems: 1,
			maxItems: MAX_FEATURES,
		})
		@IsArray()
		@ArrayMinSize(1)
		@ArrayMaxSize(MAX_FEATURES)
		@IsObject({ each: true })
		@ValidateNested({ each: true })
		@Type(() => Feature)
		features: Feature[];

		@ApiProperty({ type: About })
		@IsObject()
		@ValidateNested()
		@Type(() => About)
		about: About;
	}

	// A block may be left out, but a sent one is checked in full: null is not "left out".
	@ApiSchema({ name: 'HomepageContent-UpdateRequest' })
	export class UpdateRequest {
		@ApiPropertyOptional({ type: Hero })
		@ValidateIf(isSent)
		@IsObject()
		@ValidateNested()
		@Type(() => Hero)
		hero?: Hero;

		@ApiPropertyOptional({
			type: [ProductCard],
			minItems: 1,
			maxItems: MAX_PRODUCT_CARDS,
		})
		@ValidateIf(isSent)
		@IsArray()
		@ArrayMinSize(1)
		@ArrayMaxSize(MAX_PRODUCT_CARDS)
		@IsObject({ each: true })
		@ValidateNested({ each: true })
		@Type(() => ProductCard)
		products?: ProductCard[];

		@ApiPropertyOptional({ type: Combat })
		@ValidateIf(isSent)
		@IsObject()
		@ValidateNested()
		@Type(() => Combat)
		combat?: Combat;

		@ApiPropertyOptional({
			type: [Feature],
			minItems: 1,
			maxItems: MAX_FEATURES,
		})
		@ValidateIf(isSent)
		@IsArray()
		@ArrayMinSize(1)
		@ArrayMaxSize(MAX_FEATURES)
		@IsObject({ each: true })
		@ValidateNested({ each: true })
		@Type(() => Feature)
		features?: Feature[];

		@ApiPropertyOptional({ type: About })
		@ValidateIf(isSent)
		@IsObject()
		@ValidateNested()
		@Type(() => About)
		about?: About;
	}

	@ApiSchema({ name: 'HomepageContent-LocaleParams' })
	export class LocaleParams {
		@ApiProperty({ enum: HOMEPAGE_LOCALES, example: 'en' })
		@IsIn(HOMEPAGE_LOCALES)
		locale: HomepageLocale;
	}

	@ApiSchema({ name: 'HomepageContent-Card' })
	export class Card {
		@ApiProperty({ example: '0193a4b2-5c6d-7e8f-9a0b-1c2d3e4f5a6b' })
		id: string;

		@ApiProperty({ enum: HOMEPAGE_LOCALES, example: 'en' })
		locale: HomepageLocale;

		@ApiProperty({ type: Hero })
		hero: Hero;

		@ApiProperty({ type: [ProductCard] })
		products: ProductCard[];

		@ApiProperty({ type: Combat })
		combat: Combat;

		@ApiProperty({ type: [Feature] })
		features: Feature[];

		@ApiProperty({ type: About })
		about: About;

		@ApiProperty({ type: String, format: 'date-time' })
		createdAt: Date;

		@ApiProperty({ type: String, format: 'date-time' })
		updatedAt: Date;
	}
}
