import { Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Max, Min } from 'class-validator';

const MAX_PORT = 65_535;
const ENVIRONMENTS = ['dev', 'e2e', 'production'];

export class EnvironmentVariables {
	@IsIn(ENVIRONMENTS)
	NODE_ENV!: string;

	@IsString()
	DATABASE_URL!: string;

	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(MAX_PORT)
	PORT!: number;
}
