// Checks of the nestjs stack from claude-kit (Р-17), run by .claude/kit/checks.mjs.
// Managed by kit: changes go to the kit repository, not here.
//
//   error-registry — every *.error-statuses.ts table is spread into src/app/error-statuses.ts (errors.md);
//   seed-registry  — every class of *.seed.ts is in the array of src/app/seeds.ts exactly once (seeds.md);
//   env-example    — fields of the class in <config role>/env.schema.ts match .env.example (config.md).

import { dirname, posix } from 'node:path';

const ERROR_REGISTRY = 'src/app/error-statuses.ts';
const SEED_REGISTRY = 'src/app/seeds.ts';
const ENV_EXAMPLE = '.env.example';
const ENV_SCHEMA_FILE = 'env.schema.ts';
const NOT_IN_SCHEMA = /^#\s*kit:not-in-schema\b/;
const SERVER_ERROR_FROM = 500;

// ---------------------------------------------------------------- AST helpers

const WRAPPERS = ['TSSatisfiesExpression', 'TSAsExpression', 'TSNonNullExpression', 'ParenthesizedExpression', 'TSTypeAssertion'];
const unwrap = (node) => (node !== null && WRAPPERS.includes(node.type) ? unwrap(node.expression) : node);

const keyName = (key) => (key.type === 'Identifier' ? key.name : typeof key.value === 'string' ? key.value : null);

// Exported `const NAME = <init>` declarations.
const exportedConsts = (program) =>
  program.body
    .filter((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'VariableDeclaration')
    .flatMap((node) => node.declaration.declarations)
    .filter((declarator) => declarator.id.type === 'Identifier' && declarator.init !== null)
    .map((declarator) => ({ name: declarator.id.name, init: unwrap(declarator.init) }));

const exportedClasses = (program) =>
  program.body
    .filter((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'ClassDeclaration' && node.declaration.id !== null)
    .map((node) => node.declaration);

// Local name → { imported, file } for imports with a relative path, resolved against the importing file.
const importsOf = (program, path) => {
  const out = new Map();
  program.body
    .filter((node) => node.type === 'ImportDeclaration' && node.source.value.startsWith('.'))
    .forEach((node) => {
      const file = posix.normalize(posix.join(dirname(path), node.source.value));
      node.specifiers
        .filter((specifier) => specifier.type === 'ImportSpecifier')
        .forEach((specifier) => out.set(specifier.local.name, { imported: keyName(specifier.imported), file }));
    });
  return out;
};

// src/core/<module> or src/modules/<module> of a path, or null.
const moduleDirOf = (path) => {
  const [src, kind, module] = path.split('/');
  return src === 'src' && (kind === 'core' || kind === 'modules') && module !== undefined ? `${src}/${kind}/${module}` : null;
};

const lineOf = (text, offset) => text.slice(0, offset).split('\n').length;

// ---------------------------------------------------------------- error-registry

const readTable = (path, program) => {
  const objects = exportedConsts(program).filter((item) => item.init.type === 'ObjectExpression');
  if (objects.length !== 1) return { problems: [`${path}: export exactly one table { CODE: status } (found ${objects.length})`] };
  const [{ name, init }] = objects;
  const problems = [];
  const codes = new Map();
  init.properties.forEach((property) => {
    if (property.type !== 'Property' || keyName(property.key) === null) {
      problems.push(`${path}: ${name} holds only CODE: status pairs, no spreads or computed keys`);
      return;
    }
    const code = keyName(property.key);
    const value = unwrap(property.value);
    if (value.type !== 'Literal' || typeof value.value !== 'number') problems.push(`${path}: status of ${code} is not a number literal`);
    else if (value.value >= SERVER_ERROR_FROM) problems.push(`${path}: ${code} has status ${value.value} — a table lists client rejections only; a fault goes out as 500 by itself`);
    else codes.set(code, value.value);
  });
  return { name, codes, problems };
};

const errorRegistry = async (context) => {
  const paths = context.files('src', (path) => path.endsWith('.error-statuses.ts') && path !== ERROR_REGISTRY);
  const problems = [];
  const tables = [];
  for (const path of paths) {
    const { program, error } = await context.parse(path);
    if (error !== null) {
      problems.push(error);
      continue;
    }
    const table = readTable(path, program);
    problems.push(...table.problems);
    if (table.name !== undefined) tables.push({ path, ...table });
  }
  const owners = new Map();
  tables.forEach((table) =>
    table.codes.forEach((_status, code) => {
      if (owners.has(code)) problems.push(`${code} is in two tables: ${owners.get(code)} and ${table.path}`);
      else owners.set(code, table.path);
    }),
  );
  if (!context.exists(ERROR_REGISTRY)) {
    if (tables.length > 0) problems.push(`${ERROR_REGISTRY} not found: the tables of modules must be spread into the registry`);
    return problems;
  }
  const { program, error } = await context.parse(ERROR_REGISTRY);
  if (error !== null) return [...problems, error];
  const registries = exportedConsts(program).filter((item) => item.init.type === 'ObjectExpression');
  if (registries.length !== 1) return [...problems, `${ERROR_REGISTRY}: export exactly one registry object (found ${registries.length})`];
  const imports = importsOf(program, ERROR_REGISTRY);
  const spread = [];
  registries[0].init.properties.forEach((property) => {
    if (property.type === 'SpreadElement' && property.argument.type === 'Identifier') {
      spread.push(imports.get(property.argument.name) ?? { imported: property.argument.name, file: ERROR_REGISTRY });
      return;
    }
    const value = property.type === 'Property' ? unwrap(property.value) : null;
    if (value?.type === 'Literal' && typeof value.value === 'number' && value.value >= SERVER_ERROR_FROM) {
      problems.push(`${ERROR_REGISTRY}: ${keyName(property.key)} has status ${value.value} — the registry has no statuses from 500`);
    }
  });
  tables.forEach((table) => {
    const found = spread.some((item) => item.imported === table.name && moduleDirOf(item.file) !== null && moduleDirOf(item.file) === moduleDirOf(table.path));
    if (!found) problems.push(`${table.path}: ${table.name} is not spread into ${ERROR_REGISTRY} — its codes would go out as 500`);
  });
  return problems;
};

// ---------------------------------------------------------------- seed-registry

const seedRegistry = async (context) => {
  const paths = context.files('src', (path) => path.endsWith('.seed.ts'));
  const problems = [];
  const seeds = [];
  for (const path of paths) {
    const { program, error } = await context.parse(path);
    if (error !== null) {
      problems.push(error);
      continue;
    }
    const classes = exportedClasses(program);
    if (classes.length !== 1) problems.push(`${path}: export exactly one seed class (found ${classes.length})`);
    else seeds.push({ path, name: classes[0].id.name });
  }
  if (!context.exists(SEED_REGISTRY)) {
    if (seeds.length > 0) problems.push(`${SEED_REGISTRY} not found: every seed must be in its array`);
    return problems;
  }
  const { program, error } = await context.parse(SEED_REGISTRY);
  if (error !== null) return [...problems, error];
  const lists = exportedConsts(program).filter((item) => item.init.type === 'ArrayExpression');
  if (lists.length !== 1) return [...problems, `${SEED_REGISTRY}: export exactly one array of seed classes (found ${lists.length})`];
  const imports = importsOf(program, SEED_REGISTRY);
  const listed = [];
  lists[0].init.elements.forEach((element) => {
    if (element?.type !== 'Identifier') problems.push(`${SEED_REGISTRY}: the array holds seed classes only`);
    else listed.push({ local: element.name, ...(imports.get(element.name) ?? { imported: element.name, file: SEED_REGISTRY }) });
  });
  const isSeed = (item, seed) => item.imported === seed.name && moduleDirOf(item.file) !== null && moduleDirOf(item.file) === moduleDirOf(seed.path);
  seeds.forEach((seed) => {
    const count = listed.filter((item) => isSeed(item, seed)).length;
    if (count === 0) problems.push(`${seed.path}: ${seed.name} is not in ${SEED_REGISTRY} — it never runs`);
    if (count > 1) problems.push(`${SEED_REGISTRY}: ${seed.name} is listed ${count} times`);
  });
  listed
    .filter((item) => !seeds.some((seed) => isSeed(item, seed)))
    .forEach((item) => problems.push(`${SEED_REGISTRY}: ${item.local} is not a seed class from a *.seed.ts file of a module`));
  return problems;
};

// ---------------------------------------------------------------- env-example

// Variables of .env.example with their lines; a "# kit:not-in-schema: why" line exempts the next variable.
export const parseEnvExample = (text) => {
  const variables = [];
  const problems = [];
  let exempt = false;
  text.split('\n').forEach((raw, index) => {
    const line = raw.trim();
    if (line === '') return;
    if (line.startsWith('#')) {
      if (NOT_IN_SCHEMA.test(line)) exempt = true;
      return;
    }
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line);
    if (match === null) problems.push(`${ENV_EXAMPLE}:${index + 1}: expected NAME=value`);
    else variables.push({ name: match[1], line: index + 1, exempt });
    exempt = false;
  });
  return { variables, problems };
};

const envExample = async (context) => {
  const configPath = context.roles.config?.path;
  if (configPath === undefined) return [];
  const schemaPath = posix.join(configPath, ENV_SCHEMA_FILE);
  const hasSchema = context.exists(schemaPath);
  const hasExample = context.exists(ENV_EXAMPLE);
  if (!hasSchema && !hasExample) return [];
  if (!hasExample) return [`${ENV_EXAMPLE} not found: it lists every variable of ${schemaPath}`];
  if (!hasSchema) return [`${schemaPath} not found: the configuration schema is one exported class, a field per variable (config.md)`];
  const { program, error } = await context.parse(schemaPath);
  if (error !== null) return [error];
  const classes = exportedClasses(program);
  if (classes.length !== 1) return [`${schemaPath}: export exactly one schema class (found ${classes.length})`];
  const fields = classes[0].body.body
    .filter((member) => member.type === 'PropertyDefinition' && !member.static && keyName(member.key) !== null)
    .map((member) => ({ name: keyName(member.key), line: lineOf(context.read(schemaPath), member.key.start) }));
  const { variables, problems } = parseEnvExample(context.read(ENV_EXAMPLE));
  const seen = new Map();
  variables.forEach((variable) => {
    if (seen.has(variable.name)) problems.push(`${ENV_EXAMPLE}:${variable.line}: ${variable.name} repeats line ${seen.get(variable.name)}`);
    else seen.set(variable.name, variable.line);
  });
  const names = new Set(fields.map((field) => field.name));
  variables
    .filter((variable) => !variable.exempt && !names.has(variable.name) && seen.get(variable.name) === variable.line)
    .forEach((variable) =>
      problems.push(`${ENV_EXAMPLE}:${variable.line}: ${variable.name} is not in ${schemaPath}; a variable for a tool goes under a "# kit:not-in-schema: <why>" line`),
    );
  fields
    .filter((field) => !seen.has(field.name))
    .forEach((field) => problems.push(`${schemaPath}:${field.line}: ${field.name} is missing in ${ENV_EXAMPLE}`));
  return problems;
};

export const checks = [
  { id: 'error-registry', run: errorRegistry },
  { id: 'seed-registry', run: seedRegistry },
  { id: 'env-example', run: envExample },
];
