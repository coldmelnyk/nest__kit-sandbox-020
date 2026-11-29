#!/usr/bin/env node
// Checks from claude-kit (docs/decisions.md of claude-kit, Р-17): rules that compare files of the project,
// such as a registry against the tables it must list. Managed by kit: changes go to the kit repository.
//
//   node .claude/kit/checks.mjs [--root <dir>]   exit 0 — no violations, 1 — violations or misconfiguration
//
// Every module in .claude/kit/checks/ exports `checks`: [{ id, run(context) → string[] }]. A module comes
// with the stack or addon that needs it. Parsing uses oxc-parser from the project's dev dependencies.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

export class CheckSetupError extends Error {}

const toPosix = (path) => path.split('\\').join('/');

// Project files under a folder, as posix paths from the root; node_modules and dot folders are skipped.
const listFiles = (root, dir) => {
  const full = join(root, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .sort()
    .flatMap((name) => {
      if (name === 'node_modules' || name.startsWith('.')) return [];
      const rel = toPosix(join(dir, name));
      return statSync(join(root, rel)).isDirectory() ? listFiles(root, rel) : [rel];
    });
};

// What a check gets: the root, the lock, file helpers and a lazy parser.
export const createContext = (root) => {
  const lockFile = join(root, '.claude', 'kit.json');
  if (!existsSync(lockFile)) throw new CheckSetupError('.claude/kit.json not found');
  const lock = JSON.parse(readFileSync(lockFile, 'utf8'));
  const [pkg] = lock.packages ?? [];
  let parseSync;
  const parser = () => {
    if (parseSync !== undefined) return parseSync;
    let path;
    try {
      path = createRequire(join(root, 'package.json')).resolve('oxc-parser');
    } catch {
      throw new CheckSetupError('oxc-parser is not installed in the project: npm install --save-dev oxc-parser');
    }
    return import(pathToFileURL(path).href).then((module) => {
      parseSync = module.parseSync;
      return parseSync;
    });
  };
  const exists = (path) => existsSync(join(root, path));
  const read = (path) => readFileSync(join(root, path), 'utf8');
  return {
    root,
    lock,
    roles: pkg?.roles ?? {},
    exists,
    read,
    files: (dir, test) => listFiles(root, dir).filter((path) => test(path)),
    // ESTree program of a TypeScript file; a syntax error is a violation of the file, not of kit.
    parse: async (path) => {
      const parse = await parser();
      const result = parse(path, read(path), { lang: 'ts', sourceType: 'module' });
      if (result.errors.length > 0) return { program: null, error: `${path}: cannot be parsed: ${result.errors[0].message}` };
      return { program: result.program, error: null };
    },
  };
};

export const runChecks = async (root, modules) => {
  const context = createContext(root);
  const results = [];
  for (const module of modules) {
    for (const check of module.checks ?? []) {
      const problems = await check.run(context);
      results.push({ id: check.id, problems });
    }
  }
  return results;
};

const loadModules = async (root) => {
  const dir = join(root, '.claude', 'kit', 'checks');
  if (!existsSync(dir)) return [];
  const names = readdirSync(dir).filter((name) => name.endsWith('.mjs')).sort();
  return Promise.all(names.map((name) => import(pathToFileURL(join(dir, name)).href)));
};

const main = async () => {
  const { values } = parseArgs({ options: { root: { type: 'string' } }, strict: true });
  const root = resolve(values.root ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  const prefix = process.env.GITHUB_ACTIONS === 'true' ? '::error::' : '';
  const say = (message) => process.stdout.write(`${prefix}${message.replaceAll('\n', prefix ? '%0A' : '\n')}\n`);
  let results;
  try {
    results = await runChecks(root, await loadModules(root));
  } catch (error) {
    if (!(error instanceof CheckSetupError)) throw error;
    say(`kit-checks: ${error.message}`);
    return 1;
  }
  const failed = results.filter((result) => result.problems.length > 0);
  if (failed.length === 0) {
    process.stdout.write(`kit-checks: ok (${results.map((result) => result.id).join(', ') || 'no checks'})\n`);
    return 0;
  }
  say(
    [
      'kit-checks: the project breaks rules that kit checks:',
      ...failed.flatMap((result) => result.problems.map((problem) => `  [${result.id}] ${problem}`)),
      'Each check is described in the rule that names it: .claude/rules/kit/, section «Проверяется автоматически».',
    ].join('\n'),
  );
  return 1;
};

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
