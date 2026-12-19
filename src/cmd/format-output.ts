import type { OutputFormat } from './local-config';

type TomlValue = string | number | boolean | TomlValue[] | { [key: string]: TomlValue };

export function formatOutput(value: unknown, format: OutputFormat): string {
  if (format === 'json') return JSON.stringify(value, null, 2) ?? 'null';
  if (format === 'toml') return Bun.TOML.stringify(toTomlValue(value) ?? {}) ?? '';
  return formatText(value);
}

function toTomlValue(value: unknown): TomlValue | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      const converted = toTomlValue(item);
      return converted === undefined ? [] : [converted];
    });
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value).flatMap(([key, item]) => {
      const converted = toTomlValue(item);
      return converted === undefined ? [] : [[key, converted]];
    });
    return Object.fromEntries(entries);
  }
  return String(value);
}

function formatText(value: unknown, indent = 0, prefix = ''): string {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        isRecord(item)
          ? formatText(item, indent, '- ')
          : `${' '.repeat(indent)}- ${formatScalar(item)}`,
      )
      .join('\n');
  }
  if (!isRecord(value)) return `${' '.repeat(indent)}${formatScalar(value)}`;

  const lines: string[] = [];
  for (const [index, [key, item]] of Object.entries(value).entries()) {
    const itemPrefix = index === 0 ? prefix : '';
    const itemIndent = prefix && index > 0 ? indent + 2 : indent;
    const contentIndent = indent + (prefix ? 2 : 0);
    if (isRecord(item)) {
      lines.push(`${' '.repeat(itemIndent)}${itemPrefix}${key}:`);
      lines.push(formatText(item, contentIndent + 2));
    } else if (Array.isArray(item)) {
      lines.push(`${' '.repeat(itemIndent)}${itemPrefix}${key}:`);
      lines.push(formatText(item, contentIndent + 2));
    } else {
      lines.push(`${' '.repeat(itemIndent)}${itemPrefix}${key}: ${formatScalar(item)}`);
    }
  }
  return lines.join('\n');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function formatScalar(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'string') return value === '' ? '""' : value;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
