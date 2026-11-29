#!/usr/bin/env node
// openapi-contract from claude-kit (Р-17): the API document the client gets follows api.md.
// Managed by kit: changes go to the kit repository, not here.
//
// The project's e2e builds the same document the client gets (SwaggerModule.createDocument) and expects no violations:
//   import { checkOpenApi } from '../../.claude/kit/openapi-contract.mjs';
//   expect(checkOpenApi(document)).toEqual([]);
// Or from a saved document:
//   node .claude/kit/openapi-contract.mjs openapi.json   exit 0 — no violations, 1 — violations
//
// errorResponse — the schema name of the error body; by default the errorResponse role from .claude/kit.json.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const METHODS = ['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace'];
const JSON_TYPE = 'application/json';
const NO_CONTENT = '204';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const refTo = (name) => `#/components/schemas/${name}`;

// The DTO a schema points to: { $ref } or an array of { $ref }.
const refOf = (schema) => {
  if (!isObject(schema)) return null;
  if (typeof schema.$ref === 'string') return schema.$ref;
  if (schema.type === 'array' && isObject(schema.items) && typeof schema.items.$ref === 'string') return schema.items.$ref;
  return null;
};

const jsonSchemaOf = (response) => (isObject(response) && isObject(response.content) ? response.content[JSON_TYPE]?.schema : undefined);

const isEmptySchema = (schema) =>
  isObject(schema) &&
  schema.enum === undefined &&
  !['$ref', 'allOf', 'oneOf', 'anyOf', 'items', 'additionalProperties'].some((key) => schema[key] !== undefined) &&
  (schema.type === undefined || schema.type === 'object') &&
  (!isObject(schema.properties) || Object.keys(schema.properties).length === 0);

const checkOperation = (path, method, operation, pathParameters, errorRef, seenIds) => {
  const at = `${method.toUpperCase()} ${path}`;
  const problems = [];
  if (typeof operation.summary !== 'string' || operation.summary.trim() === '') problems.push(`${at}: no summary (@ApiOperation({ summary }))`);
  if (!Array.isArray(operation.tags) || operation.tags.length === 0) problems.push(`${at}: no tag (@ApiTags on the controller)`);
  if (typeof operation.operationId !== 'string' || operation.operationId === '') problems.push(`${at}: no operationId`);
  else if (seenIds.has(operation.operationId)) problems.push(`${at}: operationId ${operation.operationId} is also used by ${seenIds.get(operation.operationId)}`);
  else seenIds.set(operation.operationId, at);

  const responses = isObject(operation.responses) ? operation.responses : {};
  const success = Object.keys(responses).filter((code) => /^2\d\d$/.test(code));
  if (success.length !== 1) problems.push(`${at}: ${success.length} success responses, expected exactly one`);
  success.forEach((code) => {
    const schema = jsonSchemaOf(responses[code]);
    if (code === NO_CONTENT) {
      if (isObject(responses[code]?.content) && Object.keys(responses[code].content).length > 0) problems.push(`${at}: 204 has a body`);
    } else if (refOf(schema) === null) problems.push(`${at}: response ${code} does not point to a DTO`);
  });
  Object.keys(responses)
    .filter((code) => /^[45]\d\d$/.test(code))
    .forEach((code) => {
      if (refOf(jsonSchemaOf(responses[code])) !== errorRef) problems.push(`${at}: error ${code} is not described with ${errorRef.split('/').at(-1)}`);
    });

  const parameters = [...pathParameters, ...(Array.isArray(operation.parameters) ? operation.parameters : [])].filter(isObject);
  const hasInput = parameters.some((parameter) => ['path', 'query'].includes(parameter.in)) || operation.requestBody !== undefined;
  if (hasInput && responses['400'] === undefined) problems.push(`${at}: has input but no 400`);
  [...path.matchAll(/\{([^}]+)\}/g)].forEach(([, name]) => {
    const parameter = parameters.find((item) => item.in === 'path' && item.name === name);
    if (parameter === undefined) problems.push(`${at}: path parameter ${name} is not described`);
    else if (!isObject(parameter.schema)) problems.push(`${at}: path parameter ${name} has no schema`);
    if (name === 'id') problems.push(`${at}: path parameter is named after the entity (:invoiceId), not :id`);
  });
  return problems;
};

export const checkOpenApi = (document, options = {}) => {
  if (!isObject(document) || !isObject(document.paths)) return ['the document has no paths: is it an OpenAPI document?'];
  const errorRef = refTo(options.errorResponse ?? 'ErrorResponse');
  const seenIds = new Map();
  const problems = Object.entries(document.paths).flatMap(([path, item]) => {
    if (!isObject(item)) return [];
    const pathParameters = Array.isArray(item.parameters) ? item.parameters : [];
    return METHODS.filter((method) => isObject(item[method])).flatMap((method) => checkOperation(path, method, item[method], pathParameters, errorRef, seenIds));
  });
  const schemas = isObject(document.components?.schemas) ? document.components.schemas : {};
  Object.entries(schemas)
    .filter(([, schema]) => isEmptySchema(schema))
    .forEach(([name]) => problems.push(`schema ${name} is empty: a DTO field without @ApiProperty?`));
  if (Object.keys(document.paths).length > 0 && schemas[errorRef.split('/').at(-1)] === undefined) {
    problems.push(`schema ${errorRef.split('/').at(-1)} is missing from components`);
  }
  return problems;
};

const main = () => {
  const [file] = process.argv.slice(2);
  if (file === undefined) {
    process.stderr.write('usage: node .claude/kit/openapi-contract.mjs <openapi.json>\n');
    return 1;
  }
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const lockFile = join(root, '.claude', 'kit.json');
  const lock = existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, 'utf8')) : {};
  const errorResponse = lock.packages?.[0]?.roles?.errorResponse?.name;
  const problems = checkOpenApi(JSON.parse(readFileSync(resolve(file), 'utf8')), errorResponse === undefined ? {} : { errorResponse });
  if (problems.length === 0) {
    process.stdout.write('openapi-contract: ok\n');
    return 0;
  }
  process.stdout.write(`openapi-contract: the API document breaks api.md:\n${problems.map((problem) => `  ${problem}`).join('\n')}\n`);
  return 1;
};

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
