import { execSync } from 'node:child_process';

export const setup = (): void => {
	if (process.env['NODE_ENV'] !== 'e2e') {
		throw new Error('e2e runs only with NODE_ENV=e2e');
	}
	// Through the shell: on Windows npx is npx.cmd, which execFileSync does not find.
	execSync('npx prisma migrate deploy', { stdio: 'inherit' });
};
