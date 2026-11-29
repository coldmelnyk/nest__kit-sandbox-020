// oxlint plugin from claude-kit for the nestjs stack (docs/decisions.md of claude-kit, Р-14).
// Managed by kit: changes go to the kit repository, not here. Settings live in .oxlintrc.json.
//
//   kit/boundaries — import directions between layers and modules (rules layers.md, modules.md, ports.md, app-shared.md);
//   kit/bans       — bypasses of roles and other forbidden calls or syntax (roles.md, code-style.md and the rules that name a role).
//
// Rule options are a list of objects: kit layers and the project each add their own, and they are combined.
// Paths in options are relative to the project root; oxlint runs from it (npm run lint).

import { dirname, posix, relative } from 'node:path';

const toPosix = (path) => path.split('\\').join('/');
const fileOf = (context) => toPosix(relative(context.cwd, context.filename));

// gitignore-like globs: ** — any depth, * — within a segment, {a,b} — alternatives.
const globCache = new Map();
const globToRegExp = (glob) => {
  if (globCache.has(glob)) return globCache.get(glob);
  let out = '';
  for (let index = 0; index < glob.length; index += 1) {
    const char = glob[index];
    if (char === '*' && glob[index + 1] === '*') {
      const slash = glob[index + 2] === '/';
      out += slash ? '(?:.*/)?' : '.*';
      index += slash ? 2 : 1;
    } else if (char === '*') out += '[^/]*';
    else if (char === '?') out += '[^/]';
    else if (char === '{') out += '(?:';
    else if (char === '}') out += ')';
    else if (char === ',' && glob.lastIndexOf('{', index) > glob.lastIndexOf('}', index)) out += '|';
    else out += char.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  const regExp = new RegExp(`^${out}$`);
  globCache.set(glob, regExp);
  return regExp;
};
export const matchesGlob = (path, globs) => globs.some((glob) => globToRegExp(glob).test(path));

const sourceOf = (node) => (node.source !== null && node.source !== undefined && typeof node.source.value === 'string' ? node.source : null);

// Every way a file names another module: import, export from, import().
const onImports = (handle) => {
  const declaration = (node) => {
    const source = sourceOf(node);
    if (source !== null) handle(source, node);
  };
  return {
    ImportDeclaration: declaration,
    ExportNamedDeclaration: declaration,
    ExportAllDeclaration: declaration,
    ImportExpression: (node) => {
      if (node.source.type === 'Literal' && typeof node.source.value === 'string') handle(node.source, node);
    },
  };
};

// ---------------------------------------------------------------- kit/boundaries

const LAYERS = ['domain', 'ports', 'application', 'infrastructure', 'presentation'];
const MODULE_KINDS = { core: 'core', modules: 'feature' };
const INDEX = /^index(\.[cm]?[jt]s)?$/;
const SELECT = /\.select(\.[cm]?[jt]s)?$/;

// What a project path is in the nestjs layout.
export const classify = (path, srcDir) => {
  const segments = path.split('/');
  if (segments[0] !== srcDir) return { zone: 'outside' };
  const rest = segments.slice(1);
  if (rest.length === 0) return { zone: 'other' };
  if (rest[0] === 'shared' || rest[0] === 'generated' || rest[0] === 'app') return { zone: rest[0] };
  if (rest.length === 1) return { zone: 'entry' };
  const kind = MODULE_KINDS[rest[0]];
  if (kind === undefined) return { zone: 'other' };
  const module = rest[1];
  if (rest.length === 2) return { zone: 'module', kind, module, layer: 'index' };
  if (rest.length === 3) return { zone: 'module', kind, module, layer: INDEX.test(rest[2]) ? 'index' : 'root' };
  if (!LAYERS.includes(rest[2])) return { zone: 'module', kind, module, layer: 'root' };
  const select = rest[2] === 'infrastructure' && rest.length === 4 && SELECT.test(rest[3]);
  return { zone: 'module', kind, module, layer: select ? 'select' : rest[2] };
};

// Layers of its own module a layer may import (layers.md, ports.md).
const OWN_MODULE = {
  domain: ['domain'],
  ports: ['domain', 'ports'],
  application: ['domain', 'ports', 'select', 'application'],
  infrastructure: ['domain', 'ports', 'select', 'infrastructure'],
  select: ['domain', 'ports', 'select', 'infrastructure'],
  presentation: ['domain', 'select', 'application', 'presentation'],
};
const MAY_USE_GENERATED = ['infrastructure', 'select', 'root'];
const NO_FRAMEWORKS = ['domain', 'ports'];

const mergeBoundaryOptions = (options) =>
  options.reduce(
    (out, item) => ({
      srcDir: item.srcDir ?? out.srcDir,
      coreDeps: [...out.coreDeps, ...(item.coreDeps ?? [])],
      frameworks: [...out.frameworks, ...(item.frameworks ?? [])],
    }),
    { srcDir: 'src', coreDeps: [], frameworks: [] },
  );

const packageMatches = (specifier, patterns) =>
  patterns.some((pattern) => (pattern.endsWith('/*') ? specifier.startsWith(pattern.slice(0, -1)) : specifier === pattern || specifier.startsWith(`${pattern}/`)));

const where = (target) => (target.zone === 'module' ? `${target.kind === 'core' ? 'core' : 'modules'}/${target.module}/${target.layer}` : target.zone);

// The reason an import breaks the layout, or null.
export const boundaryViolation = (from, to, settings) => {
  if (from.zone === 'outside' || from.zone === 'other' || from.zone === 'generated') return null;
  if (to.zone === 'outside' || to.zone === 'other') return null;
  if (from.zone === 'shared') return to.zone === 'shared' || to.zone === 'generated' ? null : 'shared/ импортирует только shared/ и generated/ (app-shared.md)';
  if (from.zone === 'app' || from.zone === 'entry') {
    return to.zone === 'module' && to.layer !== 'index' ? `${from.zone === 'app' ? 'app/' : 'точка входа'} берёт из модуля только index.ts, а не ${where(to)} (modules.md)` : null;
  }
  const layer = from.layer;
  if (to.zone === 'app' || to.zone === 'entry') return 'модули не импортируют app/ и точки входа (app-shared.md)';
  if (to.zone === 'shared') return layer === 'domain' ? 'domain/ импортирует только domain/ своего модуля, не shared/ (layers.md)' : null;
  if (to.zone === 'generated') return MAY_USE_GENERATED.includes(layer) ? null : `generated/ — только в infrastructure/, не в ${layer}/ (layers.md)`;
  if (to.module === from.module && to.kind === from.kind) {
    if (layer === 'root' || layer === 'index') return null;
    return OWN_MODULE[layer].includes(to.layer) ? null : `${layer}/ не импортирует ${to.layer === 'select' ? 'выборки' : `${to.layer}/`} своего модуля (layers.md)`;
  }
  if (layer === 'domain') return `domain/ импортирует только domain/ своего модуля, не ${where(to)} (layers.md)`;
  if (to.layer !== 'index') return `снаружи модуля импортируется только его index.ts, а не ${where(to)} (modules.md)`;
  if (to.kind === 'feature') {
    return from.kind === 'feature'
      ? `прикладной модуль не импортирует другой прикладной: ${to.module} (modules.md)`
      : `ядро не импортирует прикладные модули: ${to.module} (modules.md)`;
  }
  if (from.kind === 'core' && !settings.coreDeps.includes(`${from.module} -> ${to.module}`)) {
    return `зависимости ядра от ядра «${from.module} -> ${to.module}» нет в списке: это вопрос владельцу проекта (modules.md)`;
  }
  return null;
};

const boundaries = {
  meta: {
    type: 'problem',
    docs: { description: 'Import directions between layers and modules of the nestjs stack' },
    schema: { type: 'array', items: { type: 'object' } },
  },
  create(context) {
    const settings = mergeBoundaryOptions(context.options);
    const file = fileOf(context);
    const from = classify(file, settings.srcDir);
    if (from.zone === 'outside' || from.zone === 'other') return {};
    return onImports((source) => {
      const specifier = source.value;
      const report = (message) => context.report({ node: source, message: `[boundaries] ${message}` });
      if (specifier.startsWith('.')) {
        const target = posix.normalize(posix.join(dirname(file), specifier));
        const reason = boundaryViolation(from, classify(target, settings.srcDir), settings);
        if (reason !== null) report(reason);
      } else if (specifier.startsWith(`${settings.srcDir}/`)) {
        const reason = boundaryViolation(from, classify(posix.normalize(specifier), settings.srcDir), settings);
        if (reason !== null) report(reason);
      } else if (from.zone === 'module' && NO_FRAMEWORKS.includes(from.layer) && packageMatches(specifier, settings.frameworks)) {
        report(`${from.layer}/ без Nest и ORM: ${specifier} (layers.md)`);
      }
    });
  },
};

// ---------------------------------------------------------------- kit/bans

// "a.b.c" for a chain of plain member accesses, otherwise null.
const dottedName = (node) => {
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    const object = dottedName(node.object);
    return object === null ? null : `${object}.${node.property.name}`;
  }
  return null;
};

const propertyName = (node) => {
  if (!node.computed && node.property.type === 'Identifier') return node.property.name;
  if (node.computed && node.property.type === 'Literal' && typeof node.property.value === 'string') return node.property.value;
  return null;
};

// "Date.now" matches exactly; a name without a dot also matches as the last segment (crypto.randomUUID).
const calleeMatches = (callee, name) => {
  const dotted = dottedName(callee);
  if (dotted === null) return false;
  return name.includes('.') ? dotted === name : dotted === name || dotted.endsWith(`.${name}`);
};

const importedNames = (node) => (node.specifiers ?? []).filter((specifier) => specifier.type === 'ImportSpecifier' || specifier.type === 'ExportSpecifier').map((specifier) => (specifier.imported ?? specifier.local).name ?? (specifier.imported ?? specifier.local).value);

const typeOnly = (node) => node.importKind === 'type' || node.exportKind === 'type';

const bans = {
  meta: {
    type: 'problem',
    docs: { description: 'Bypasses of roles (time, ids, randomness, event log, configuration, database, test helpers) and forbidden syntax' },
    schema: { type: 'array', items: { type: 'object' } },
  },
  create(context) {
    const file = fileOf(context);
    const active = context.options.filter((ban) => matchesGlob(file, ban.files ?? ['**']) && !matchesGlob(file, ban.allow ?? []));
    if (active.length === 0) return {};
    const report = (ban, node) => context.report({ node, message: `[${ban.id}] ${ban.message}` });
    const each = (kind, visit) => active.forEach((ban) => (ban.forbid ?? []).filter((matcher) => matcher[kind] !== undefined).forEach((matcher) => visit(ban, matcher)));

    const handlers = new Map();
    const on = (type, handler) => handlers.set(type, [...(handlers.get(type) ?? []), handler]);
    each('call', (ban, matcher) => on('CallExpression', (node) => calleeMatches(node.callee, matcher.call) && report(ban, node)));
    each('new', (ban, matcher) =>
      on('NewExpression', (node) => dottedName(node.callee) === matcher.new && (matcher.args === undefined || node.arguments.length === matcher.args) && report(ban, node)),
    );
    each('member', (ban, matcher) => on('MemberExpression', (node) => dottedName(node) === matcher.member && report(ban, node)));
    each('property', (ban, matcher) => on('MemberExpression', (node) => propertyName(node) === matcher.property && report(ban, node)));
    each('global', (ban, matcher) => on('MemberExpression', (node) => node.object.type === 'Identifier' && node.object.name === matcher.global && report(ban, node)));
    each('node', (ban, matcher) => on(matcher.node, (node) => report(ban, node)));

    const imports = [];
    each('import', (ban, matcher) => imports.push([ban, matcher]));
    const checkImport = (source, node) => {
      if (typeOnly(node)) return;
      const specifier = source.value;
      imports.forEach(([ban, matcher]) => {
        if (specifier !== matcher.import && !specifier.startsWith(`${matcher.import}/`)) return;
        if (matcher.names === undefined && matcher.namePattern === undefined) return report(ban, source);
        const names = importedNames(node);
        const pattern = matcher.namePattern === undefined ? null : new RegExp(matcher.namePattern);
        if (names.some((name) => (matcher.names ?? []).includes(name) || (pattern !== null && pattern.test(name)))) report(ban, source);
      });
    };
    if (imports.length > 0) Object.entries(onImports(checkImport)).forEach(([type, handler]) => on(type, handler));

    return Object.fromEntries([...handlers].map(([type, list]) => [type, (node) => list.forEach((handler) => handler(node))]));
  },
};

export default {
  meta: { name: 'kit' },
  rules: { boundaries, bans },
};
