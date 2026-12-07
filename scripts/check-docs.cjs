const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { plainToInstance } = require('class-transformer');
const { validateSync } = require('class-validator');
const spec = JSON.parse(fs.readFileSync('docs/openapi.json', 'utf8'));
const methods = new Set(['get', 'post', 'patch', 'delete', 'put', 'head', 'options']);
const files = [
  'README.md',
  ...fs
    .readdirSync('docs')
    .filter((name) => name.endsWith('.md'))
    .map((name) => 'docs/' + name),
];
const constructors = new Map();
function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(file);
    else if (file.endsWith('.dto.js'))
      for (const value of Object.values(require(path.resolve(file))))
        if (typeof value === 'function') constructors.set(value.name, value);
  }
}
collect('dist/modules');
let operations = 0,
  examples = 0,
  links = 0;
function refs(value) {
  if (!value || typeof value !== 'object') return;
  if (typeof value.$ref === 'string' && value.$ref.startsWith('#/components/schemas/'))
    assert.ok(spec.components.schemas[value.$ref.split('/').at(-1)], value.$ref);
  for (const child of Object.values(value)) refs(child);
}
refs(spec);
for (const [route, item] of Object.entries(spec.paths))
  for (const [method, operation] of Object.entries(item)) {
    if (!methods.has(method)) continue;
    operations++;
    assert.equal(typeof operation['x-public'], 'boolean', `${method} ${route}: missing access`);
    assert.ok(operation.description, `${method} ${route}: missing description`);
    assert.ok(operation.summary, `${method} ${route}: missing summary`);
    for (const [status, response] of Object.entries(operation.responses))
      if (status.startsWith('2'))
        assert.ok(
          response.content?.['application/json']?.schema,
          `${method} ${route}: missing response`,
        );
  }
const id = '507f1f77bcf86cd799439011';
function replaceIds(value) {
  if (typeof value === 'string' && /^<.+Id>$/.test(value)) return id;
  if (Array.isArray(value)) return value.map(replaceIds);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceIds(item)]));
  return value;
}
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const href = match[1];
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [target, anchor] = href.split('#');
    const destination = target ? path.resolve(path.dirname(file), target) : path.resolve(file);
    assert.ok(fs.existsSync(destination), `${file}: ${href}`);
    if (anchor?.startsWith('schema-'))
      assert.ok(
        fs.readFileSync(destination, 'utf8').includes(`id="${anchor}"`),
        `${file}: ${href}`,
      );
    links++;
  }
  for (const match of text.matchAll(/```json\s*\n([\s\S]*?)\n```/g)) JSON.parse(match[1]);
  for (const match of text.matchAll(/```http\s*\n([\s\S]*?)\n```/g)) {
    const [request, ...rest] = match[1].split('\n');
    const [verb, url] = request.split(' ');
    const pathname = url?.split('?')[0];
    const operation = Object.entries(spec.paths).find(
      ([route, item]) =>
        item[verb.toLowerCase()] &&
        route.split('/').length === pathname?.split('/').length &&
        route
          .split('/')
          .every(
            (segment, index) => segment.startsWith('{') || segment === pathname.split('/')[index],
          ),
    )?.[1][verb.toLowerCase()];
    assert.ok(operation, `${file}: unknown example route ${request}`);
    const payloadStart = rest.findIndex((line) => line.trim() === '');
    if (
      payloadStart < 0 ||
      !rest
        .slice(payloadStart + 1)
        .join('')
        .trim()
    )
      continue;
    const data = replaceIds(JSON.parse(rest.slice(payloadStart + 1).join('\n')));
    const name = operation.requestBody?.content?.['application/json']?.schema?.$ref
      ?.split('/')
      .at(-1);
    if (!name) continue;
    const constructor = constructors.get(name);
    assert.ok(constructor, `${file}: ${name} constructor`);
    const errors = validateSync(plainToInstance(constructor, data), {
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    });
    assert.equal(errors.length, 0, `${file}: invalid ${name}: ${JSON.stringify(errors)}`);
    examples++;
  }
}
console.log(
  `Documentation checked: ${operations} operations, ${examples} request examples validated against DTOs, ${links} local links; JSON and schema references are valid.`,
);
