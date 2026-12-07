const { readFileSync, writeFileSync } = require('node:fs');
const spec = JSON.parse(readFileSync('docs/openapi.json', 'utf8'));
const schemas = spec.components?.schemas ?? {};
const newline = String.fromCharCode(10);
const backslash = String.fromCharCode(92);
const tick = String.fromCharCode(96);
const escape = (value) =>
  String(value ?? '—')
    .replaceAll('|', backslash + '|')
    .replaceAll(newline, ' ');
const code = (value) => tick + escape(value) + tick;
const schemaName = (schema) => schema?.$ref?.split('/').at(-1);
const link = (name) => `[${name}](#schema-${name.toLowerCase()})`;
function type(schema) {
  if (!schema) return '—';
  if (schema.$ref) return link(schemaName(schema));
  if (schema.allOf) return schema.allOf.map(type).join(' + ');
  if (schema.oneOf) return schema.oneOf.map(type).join(' або ');
  if (schema.type === 'array') return `array&lt;${type(schema.items)}&gt;`;
  return (
    escape(schema.type ?? (schema.properties ? 'object' : 'невизначено')) +
    (schema.format ? ` (${escape(schema.format)})` : '')
  );
}
function constraints(schema) {
  const result = [];
  if (schema.enum) result.push('enum: ' + schema.enum.map(code).join(', '));
  for (const key of [
    'minimum',
    'maximum',
    'minLength',
    'maxLength',
    'minItems',
    'maxItems',
    'pattern',
    'default',
    'example',
  ]) {
    if (schema[key] !== undefined) result.push(key + ': ' + code(JSON.stringify(schema[key])));
  }
  if (schema.description) result.push(escape(schema.description));
  return result.join('; ') || '—';
}
function body(schema) {
  if (!schema) return 'Тіло не описане.';
  if (schema.$ref) return link(schemaName(schema));
  if (schema.properties?.items && schema.properties?.meta)
    return `Сторінка: ${code('{ items, meta }')}; items — ${type(schema.properties.items)}.`;
  return type(schema);
}
const methods = ['get', 'post', 'patch', 'delete', 'put', 'head', 'options'];
const lines = [
  '# Повний довідник REST API',
  '',
  '> Генерується з `docs/openapi.json` командою `npm run docs:reference`. Не редагуйте вручну. Джерело контрактів — DTO, контролери та спільна конфігурація OpenAPI.',
  '',
  'Практичний сценарій: [workflow.md](workflow.md). Пагінація, бізнес-правила та обмеження: [api.md](api.md). Середовище та експлуатація: [operations.md](operations.md).',
  '',
  'Ролі нижче зчитані з тих самих metadata, що й guards. Вони описують доступ до ресурсу, без обмеження «лише власні записи». Не всі умови сервісів виражаються JSON Schema: звіряйтеся також із бізнес-правилами.',
  '',
  '## Маршрути',
  '',
];
let count = 0;
for (const [path, item] of Object.entries(spec.paths)) {
  for (const method of methods) {
    const operation = item[method];
    if (!operation) continue;
    count++;
    lines.push(
      `### ${method.toUpperCase()} ${path}`,
      '',
      operation.description ?? operation.summary ?? '',
      '',
      `**Доступ:** ${operation['x-public'] ? (path.endsWith('/auth/refresh') ? 'RefreshToken cookie; чинний AccessToken не потрібен' : path.endsWith('/auth/logout') ? 'надана сесія або ідемпотентне очищення без credentials' : 'публічний') : (operation['x-roles'] ?? ['admin']).map(code).join(', ')}.`,
      '',
    );
    const parameters = operation.parameters ?? [];
    if (parameters.length) {
      lines.push(
        '| Параметр | Де | Обов’язковий | Тип | Обмеження / пояснення |',
        '|---|---|---|---|---|',
      );
      for (const parameter of parameters)
        lines.push(
          `| ${code(parameter.name)} | ${parameter.in} | ${parameter.required ? 'так' : 'ні'} | ${type(parameter.schema)} | ${constraints({ ...parameter.schema, description: parameter.description ?? parameter.schema?.description })} |`,
        );
      lines.push('');
    }
    if (operation.requestBody)
      lines.push(
        `**JSON body:** ${body(operation.requestBody.content?.['application/json']?.schema)}. ${operation.requestBody.required ? 'Обов’язкове.' : 'Опційне за OpenAPI.'}`,
        '',
      );
    else if (['post', 'patch', 'delete'].includes(method))
      lines.push(
        '**Тіло:** DTO не оголошений; для команд без параметрів можна надсилати `{}`. Не передавайте службові поля.',
        '',
      );
    lines.push('| HTTP | Відповідь | Значення |', '|---|---|---|');
    for (const [status, response] of Object.entries(operation.responses))
      lines.push(
        `| ${status} | ${body(response.content?.['application/json']?.schema)} | ${escape(response.description)} |`,
      );
    lines.push('');
  }
}
lines.push(
  '## Схеми DTO та відповідей',
  '',
  '«Обов’язкове» стосується конкретного DTO у цьому довіднику. Update DTO часткові; null не є способом очистити поле. Default у таблиці відображається тільки там, де його явно містить OpenAPI; persistence defaults пояснено в [workflow.md](workflow.md) та коді схем.',
  '',
);
for (const [name, schema] of Object.entries(schemas).sort(([a], [b]) => a.localeCompare(b))) {
  lines.push(`<a id="schema-${name.toLowerCase()}"></a>`, `### ${name}`, '');
  if (schema.allOf) {
    lines.push(`Композиція: ${type(schema)}.`, '');
    for (const component of schema.allOf.filter((part) => part.properties)) {
      lines.push('| Поле | Тип | Обов’язкове | Обмеження / пояснення |', '|---|---|---|---|');
      for (const [field, property] of Object.entries(component.properties))
        lines.push(
          `| ${code(field)} | ${type(property)} | ${component.required?.includes(field) ? 'так' : 'ні'} | ${constraints(property)} |`,
        );
      lines.push('');
    }
  } else if (schema.properties) {
    lines.push('| Поле | Тип | Обов’язкове | Обмеження / пояснення |', '|---|---|---|---|');
    for (const [field, property] of Object.entries(schema.properties))
      lines.push(
        `| ${code(field)} | ${type(property)} | ${schema.required?.includes(field) ? 'так' : 'ні'} | ${constraints(property)} |`,
      );
    lines.push('');
  } else lines.push(type(schema), '');
}
writeFileSync('docs/reference.md', lines.join(newline).trimEnd() + newline);
console.log(`Generated reference: ${count} operations, ${Object.keys(schemas).length} schemas`);
