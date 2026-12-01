/**
 * Reads the design tokens (W3C Design Tokens format, the same files design
 * tools import) and turns them into the CSS custom properties the library uses.
 *
 * tokens/primitives.tokens.json        materials: road, signage, markings
 * tokens/semantic.light.tokens.json    intent, light mode
 * tokens/semantic.dark.tokens.json     intent, dark mode (same names)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const TOKENS_DIR = 'tokens';
export const OUTPUT = 'projects/design-system/src/styles/_tokens.generated.scss';

export function load(dir = TOKENS_DIR) {
  const read = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
  return {
    primitives: read('primitives.tokens.json'),
    light: read('semantic.light.tokens.json'),
    dark: read('semantic.dark.tokens.json'),
  };
}

/** Flattens a token tree into [{ path, type, value }], inheriting $type from groups. */
export function flatten(tree, path = [], inheritedType) {
  const type = tree.$type ?? inheritedType;
  if ('$value' in tree) return [{ path, type, value: tree.$value }];
  return Object.entries(tree)
    .filter(([key]) => !key.startsWith('$'))
    .flatMap(([key, child]) => flatten(child, [...path, key], type));
}

/**
 * CSS name of a token. Primitive colours drop the "color" group
 * (--pn-asphalt-900); semantic colours keep it (--pn-color-text).
 */
export function cssName(path, layer) {
  const parts = layer === 'primitive' && path[0] === 'color' ? path.slice(1) : path;
  return `--pn-${parts.join('-')}`;
}

const ALIAS = /^\{([^}]+)\}$/;

export function resolveAlias(value, primitivesByPath) {
  const match = typeof value === 'string' && value.match(ALIAS);
  if (!match) return null;
  const target = primitivesByPath.get(match[1]);
  if (!target) throw new Error(`Unknown token reference ${value}`);
  return target;
}

function dimension(v) {
  return v.value === 0 ? '0' : `${v.value}${v.unit}`;
}

function css(token, layer, primitivesByPath) {
  const ref = (value) => {
    const target = resolveAlias(value, primitivesByPath);
    return target ? `var(${cssName(target.path, 'primitive')})` : value;
  };
  switch (token.type) {
    case 'color':
      return ref(token.value);
    case 'dimension':
    case 'duration':
      return dimension(token.value);
    case 'fontFamily':
      return token.value.map((f) => (/\s/.test(f) || /^[A-Z]/.test(f) ? `"${f}"` : f)).join(', ');
    case 'number':
      return String(token.value);
    case 'cubicBezier':
      return `cubic-bezier(${token.value.join(', ')})`;
    case 'shadow':
      return token.value
        .map((s) => [s.offsetX, s.offsetY, s.blur, s.spread].map(dimension).join(' ') + ' ' + ref(s.color))
        .join(', ');
    default:
      throw new Error(`Unsupported token type ${token.type} at ${token.path.join('.')}`);
  }
}

/** Every token of a mode with its final hex colour, for checks such as contrast. */
export function resolvedColors(sets, mode) {
  const primitives = new Map(flatten(sets.primitives).map((t) => [t.path.join('.'), t]));
  const out = new Map();
  for (const token of flatten(sets[mode])) {
    if (token.type !== 'color') continue;
    out.set(token.path.slice(1).join('-'), resolveAlias(token.value, primitives)?.value ?? token.value);
  }
  return out;
}

export function generate(sets) {
  const primitives = flatten(sets.primitives);
  const byPath = new Map(primitives.map((t) => [t.path.join('.'), t]));
  const lines = (tokens, layer) => tokens.map((t) => `  ${cssName(t.path, layer)}: ${css(t, layer, byPath)};`);

  const light = flatten(sets.light);
  const dark = flatten(sets.dark);
  const names = (list) => list.map((t) => t.path.join('.')).sort().join();
  if (names(light) !== names(dark)) throw new Error('Light and dark modes must define the same semantic tokens');

  return [
    '// Generated from tokens/*.tokens.json by `npm run tokens`. Do not edit by hand.',
    '',
    '@mixin primitives {',
    ...lines(primitives, 'primitive'),
    '}',
    '',
    '@mixin light {',
    ...lines(light, 'semantic'),
    '}',
    '',
    '@mixin dark {',
    ...lines(dark, 'semantic'),
    '}',
    '',
  ].join('\n');
}
