import { Transform, Type } from 'class-transformer';
import {
	IsIn,
	IsInt,
	IsString,
	Max,
	Min,
	MinLength,
	ValidateBy,
} from 'class-validator';
import { isWebOrigin, toList } from './origins.ts';

const MAX_PORT = 65_535;
const MIN_ADMIN_API_KEY_LENGTH = 32;
const ENVIRONMENTS = ['dev', 'e2e', 'production'];

export class EnvironmentVariables {
	@IsIn(ENVIRONMENTS)
	NODE_ENV!: string;

	@IsString()
	DATABASE_URL!: string;

	@IsString()
	@MinLength(MIN_ADMIN_API_KEY_LENGTH)
	ADMIN_API_KEY!: string;

	@Transform(({ value }) => toList(value))
	@ValidateBy(
		{ name: 'isWebOrigin', validator: { validate: isWebOrigin } },
		{ each: true },
	)
	CORS_ALLOWED_ORIGINS: string[] = [];

	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(MAX_PORT)
	PORT!: number;
}
