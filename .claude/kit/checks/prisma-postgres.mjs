// Checks of the prisma-postgres addon from claude-kit (Р-17), run by .claude/kit/checks.mjs.
// Managed by kit: changes go to the kit repository, not here.
//
//   schema-conventions — names, schemas, types, relations and indexes of prisma/schema/<module>.prisma (schema.md);
//   table-ownership    — Prisma client calls to a model only from its module; foreign keys only towards the core (persistence.md).
//
// The schema is read by a small parser of the Prisma schema language below; no dependencies.

import { posix } from 'node:path';

const SCHEMA_DIR = 'prisma/schema';
const REFERENCE_VIEW = /kit:reference-view\b/;
const SNAKE = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;
const SCALARS = new Set(['String', 'Boolean', 'Int', 'BigInt', 'Float', 'Decimal', 'DateTime', 'Json', 'Bytes', 'Unsupported']);
const READ_METHODS = new Set(['findUnique', 'findUniqueOrThrow', 'findFirst', 'findFirstOrThrow', 'findMany', 'count', 'aggregate', 'groupBy']);
const WRITE_METHODS = new Set(['create', 'createMany', 'createManyAndReturn', 'update', 'updateMany', 'updateManyAndReturn', 'upsert', 'delete', 'deleteMany']);

// ---------------------------------------------------------------- Prisma schema parser

// "@db.Uuid @default(uuid()) @relation(fields: [a], references: [id])" → [{ name: 'db.Uuid', args: '' }, …]
const attributesOf = (text, marker) => {
  const out = [];
  let index = 0;
  while ((index = text.indexOf(marker, index)) !== -1) {
    if (marker === '@' && text[index + 1] === '@') {
      index += 2;
      continue;
    }
    const nameMatch = /^[A-Za-z_][\w.]*/.exec(text.slice(index + marker.length));
    if (nameMatch === null) {
      index += 1;
      continue;
    }
    let end = index + marker.length + nameMatch[0].length;
    let args = '';
    if (text[end] === '(') {
      let depth = 0;
      let inString = false;
      const start = end;
      for (; end < text.length; end += 1) {
        const char = text[end];
        if (char === '"' && text[end - 1] !== '\\') inString = !inString;
        if (inString) continue;
        if (char === '(') depth += 1;
        if (char === ')') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      args = text.slice(start + 1, end);
      end += 1;
    }
    out.push({ name: nameMatch[0], args });
    index = end;
  }
  return out;
};

const stringArg = (args) => /^\s*"([^"]*)"/.exec(args)?.[1] ?? null;
// Field names of "[a, b(sort: Desc)]" at the start of the arguments or after "fields:".
const fieldList = (args, key = null) => {
  const source = key === null ? args : (new RegExp(`${key}\\s*:\\s*(\\[[^\\]]*\\])`).exec(args)?.[1] ?? '');
  const list = /\[([^\]]*)\]/.exec(source)?.[1];
  if (list === undefined) return [];
  return list
    .split(',')
    .map((item) => /^\s*([A-Za-z_]\w*)/.exec(item)?.[1])
    .filter((name) => name !== undefined);
};

const stripComment = (line) => {
  let inString = false;
  for (let index = 0; index < line.length - 1; index += 1) {
    if (line[index] === '"' && line[index - 1] !== '\\') inString = !inString;
    if (!inString && line[index] === '/' && line[index + 1] === '/') return line.slice(0, index);
  }
  return line;
};

// Blocks of a .prisma file: { kind, name, line, docs, fields, attributes, values, body }.
export const parsePrismaSchema = (text) => {
  const blocks = [];
  let current = null;
  let docs = [];
  text.split('\n').forEach((raw, index) => {
    const line = index + 1;
    const trimmed = raw.trim();
    if (current === null) {
      if (trimmed.startsWith('///')) {
        docs.push(trimmed.slice(3).trim());
        return;
      }
      const open = /^(model|enum|view|type|datasource|generator)\s+(\w+)\s*\{/.exec(stripComment(trimmed));
      if (open !== null) {
        current = { kind: open[1], name: open[2], line, docs, fields: [], attributes: [], values: [], body: [] };
        blocks.push(current);
      }
      docs = [];
      return;
    }
    const code = stripComment(trimmed).trim();
    if (code === '}') {
      current = null;
      return;
    }
    if (code === '') return;
    current.body.push({ code, line });
    if (code.startsWith('@@')) {
      current.attributes.push(...attributesOf(code, '@@').map((attribute) => ({ ...attribute, line })));
      return;
    }
    if (current.kind === 'enum') {
      const value = /^(\w+)/.exec(code)?.[1];
      if (value !== undefined) current.values.push({ name: value, line, attributes: attributesOf(code, '@') });
      return;
    }
    const field = /^(\w+)\s+([\w.]+)(\[\])?(\?)?(.*)$/.exec(code);
    if (field !== null) {
      current.fields.push({ name: field[1], type: field[2], list: field[3] !== undefined, optional: field[4] !== undefined, attributes: attributesOf(field[5], '@'), line });
    }
  });
  return blocks;
};

const attribute = (holder, name) => holder.attributes.find((item) => item.name === name);

// ---------------------------------------------------------------- schema reading for both checks

const readSchema = (context) => {
  const files = context.files(SCHEMA_DIR, (path) => path.endsWith('.prisma'));
  const blocks = files.flatMap((path) => parsePrismaSchema(context.read(path)).map((block) => ({ ...block, path, module: posix.basename(path, '.prisma') })));
  const datasource = blocks.find((block) => block.kind === 'datasource');
  return { files, blocks, datasource };
};

const isMultiWord = (name) => /[A-Z]/.test(name);

// ---------------------------------------------------------------- schema-conventions

const schemaConventions = async (context) => {
  const { blocks, datasource } = readSchema(context);
  const problems = [];
  const at = (block, line) => `${block.path}:${line}`;
  const models = new Set(blocks.filter((block) => block.kind === 'model' || block.kind === 'view').map((block) => block.name));
  const enums = new Set(blocks.filter((block) => block.kind === 'enum').map((block) => block.name));
  const schemasLine = datasource?.body.find((item) => /^schemas\s*=/.test(item.code));
  const declaredSchemas = schemasLine === undefined ? null : [...schemasLine.code.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  const withTables = new Set();

  blocks
    .filter((block) => ['model', 'enum', 'view'].includes(block.kind))
    .forEach((block) => {
      const map = attribute(block, 'map');
      if (map === undefined) problems.push(`${at(block, block.line)}: ${block.kind} ${block.name} has no @@map("snake_case")`);
      else if (!SNAKE.test(stringArg(map.args) ?? '')) problems.push(`${at(block, map.line)}: @@map of ${block.name} is not snake_case`);
      const schema = attribute(block, 'schema');
      if (schema === undefined || stringArg(schema.args) !== block.module) {
        problems.push(`${at(block, schema?.line ?? block.line)}: ${block.kind} ${block.name} needs @@schema("${block.module}") — the name of its file`);
      }
      withTables.add(block.module);

      if (block.kind === 'enum') {
        block.values.filter((value) => !SNAKE.test(value.name)).forEach((value) => problems.push(`${at(block, value.line)}: enum value ${block.name}.${value.name} is not snake_case`));
        return;
      }
      const indexes = block.attributes.filter((item) => ['index', 'unique', 'id'].includes(item.name)).map((item) => fieldList(item.args));
      block.fields.forEach((field) => {
        const where = `${at(block, field.line)}: ${block.name}.${field.name}`;
        const isRelation = models.has(field.type);
        if (!isRelation && isMultiWord(field.name)) {
          const fieldMap = attribute(field, 'map');
          if (fieldMap === undefined) problems.push(`${where} needs @map("snake_case")`);
          else if (!SNAKE.test(stringArg(fieldMap.args) ?? '')) problems.push(`${where}: @map is not snake_case`);
        }
        if (field.type === 'Float') problems.push(`${where} is Float — money is an integer in minimal units, other numbers Int or Decimal`);
        if (attribute(field, 'id') !== undefined) {
          if (field.type !== 'String' || attribute(field, 'db.Uuid') === undefined) problems.push(`${where}: an id is String @db.Uuid`);
          if (attribute(field, 'default') !== undefined) problems.push(`${where}: an id has no @default — it comes from the ids role or the client`);
        }
        if (field.type === 'DateTime') {
          if (attribute(field, 'db.Timestamptz') === undefined) problems.push(`${where}: DateTime is @db.Timestamptz(3)`);
          if (/^\s*now\(\)/.test(attribute(field, 'default')?.args ?? '-')) problems.push(`${where}: no @default(now()) — time comes from the clock role`);
          if (attribute(field, 'updatedAt') !== undefined) problems.push(`${where}: no @updatedAt — time comes from the clock role`);
        }
        const relation = attribute(field, 'relation');
        const keys = relation === undefined ? [] : fieldList(relation.args, 'fields');
        if (keys.length > 0) {
          if (!/onDelete\s*:/.test(relation.args)) problems.push(`${where}: the relation has no onDelete`);
          const indexed =
            indexes.some((list) => keys.every((key, index) => list[index] === key)) ||
            (keys.length === 1 && block.fields.some((item) => item.name === keys[0] && (attribute(item, 'unique') !== undefined || attribute(item, 'id') !== undefined)));
          if (!indexed) problems.push(`${where}: no index starts with the foreign key [${keys.join(', ')}]`);
        }
        if (!isRelation && !SCALARS.has(field.type) && !enums.has(field.type) && !field.type.includes('.')) {
          problems.push(`${where}: unknown type ${field.type}`);
        }
      });
    });
  if (withTables.size > 0 && declaredSchemas !== null) {
    [...withTables]
      .filter((name) => !declaredSchemas.includes(name))
      .forEach((name) => problems.push(`${datasource.path}:${schemasLine.line}: schema "${name}" is not in the schemas list of the datasource`));
  } else if (withTables.size > 0 && datasource !== undefined) {
    problems.push(`${datasource.path}:${datasource.line}: the datasource has no schemas = [...] list of module schemas`);
  }
  return problems;
};

// ---------------------------------------------------------------- table-ownership

const lowerFirst = (name) => `${name[0].toLowerCase()}${name.slice(1)}`;

// core / modules and the module name of a source path.
const ownerOf = (path) => {
  const [src, kind, module] = path.split('/');
  if (src !== 'src') return null;
  if ((kind === 'core' || kind === 'modules') && module !== undefined) return { zone: kind, module };
  return { zone: kind, module: null };
};

const walk = (node, visit) => {
  if (node === null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item) => walk(item, visit));
    return;
  }
  if (typeof node.type === 'string') visit(node);
  Object.keys(node).forEach((key) => {
    if (key !== 'parent') walk(node[key], visit);
  });
};

const tableOwnership = async (context) => {
  const { blocks } = readSchema(context);
  const tables = blocks.filter((block) => block.kind === 'model' || block.kind === 'view');
  if (tables.length === 0) return [];
  const problems = [];
  const byAccessor = new Map(tables.map((block) => [lowerFirst(block.name), block]));
  const moduleKind = (module) => (context.exists(`src/core/${module}`) ? 'core' : 'modules');

  tables.forEach((block) =>
    block.fields
      .filter((field) => attribute(field, 'relation') !== undefined && fieldList(attribute(field, 'relation').args, 'fields').length > 0)
      .forEach((field) => {
        const target = tables.find((item) => item.name === field.type);
        if (target !== undefined && target.module !== block.module && moduleKind(target.module) !== 'core') {
          problems.push(`${block.path}:${field.line}: ${block.name}.${field.name} — a foreign key between modules goes only towards the core, ${target.module} is a feature module`);
        }
      }),
  );

  const sources = context.files('src', (path) => path.endsWith('.ts') && !path.startsWith('src/generated/'));
  for (const path of sources) {
    const owner = ownerOf(path);
    const { program, error } = await context.parse(path);
    if (error !== null) {
      problems.push(error);
      continue;
    }
    walk(program, (node) => {
      if (node.type !== 'CallExpression' || node.callee.type !== 'MemberExpression' || node.callee.computed) return;
      const method = node.callee.property.name;
      const target = node.callee.object;
      if (!READ_METHODS.has(method) && !WRITE_METHODS.has(method)) return;
      if (target.type !== 'MemberExpression' || target.computed || target.property.type !== 'Identifier') return;
      const table = byAccessor.get(target.property.name);
      if (table === undefined) return;
      const where = `${path}: ${target.property.name}.${method}`;
      const reference = table.kind === 'view' && table.docs.some((line) => REFERENCE_VIEW.test(line));
      if (table.kind === 'view' && WRITE_METHODS.has(method)) {
        problems.push(`${where} — ${table.name} is a view, it is only read`);
        return;
      }
      if (owner.module === null) {
        problems.push(`${where} — ${owner.zone === 'shared' ? 'shared/' : `src/${owner.zone ?? ''}`} does not touch models; ${table.name} belongs to ${table.module}`);
        return;
      }
      if (owner.module !== table.module && !reference) {
        problems.push(`${where} — ${table.name} belongs to ${table.module} (${table.path}); another module goes through its index.ts`);
      }
    });
  }
  return problems;
};

export const checks = [
  { id: 'schema-conventions', run: schemaConventions },
  { id: 'table-ownership', run: tableOwnership },
];
