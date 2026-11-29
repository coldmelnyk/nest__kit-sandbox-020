import { Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { readEnvFiles } from './env-files.ts';
import { EnvironmentVariables } from './env.schema.ts';

const readEnvironment = (
	source: Record<string, string | undefined>,
): EnvironmentVariables => {
	const values = plainToInstance(EnvironmentVariables, source);
	const errors = validateSync(values, { skipMissingProperties: false });
	if (errors.length > 0) {
		throw new Error(
			`Invalid environment: ${errors.map((error) => error.property).join(', ')}`,
		);
	}
	return values;
};

@Injectable()
export class ConfigService {
	readonly values: EnvironmentVariables = readEnvironment({
		...readEnvFiles(process.env['NODE_ENV'], process.cwd()),
		...process.env,
	});
}
