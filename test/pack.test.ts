import { describe, expect, test } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };
import { typedPackMeta } from '../src/core/pack-meta.js';
import { typedCodecRegistry } from '../src/core/registry.js';
import { typedExtensionDescriptor } from '../src/exports/control.js';
import { typedRuntimeDescriptor } from '../src/exports/runtime.js';

describe('registry', () => {
  test('resolves both codecs by id, so the runtime can dispatch to them', () => {
    expect(typedCodecRegistry.descriptorFor('typed/json@1')?.codecId).toBe('typed/json@1');
    expect(typedCodecRegistry.descriptorFor('typed/text@1')?.codecId).toBe('typed/text@1');
  });

  test('lists exactly the codecs this package ships', () => {
    expect(Array.from(typedCodecRegistry.values()).map((d) => d.codecId).sort()).toEqual([
      'typed/json@1',
      'typed/text@1',
    ]);
  });

  test('names a built-in Postgres data type for each, so a column can be stored', () => {
    expect(typedCodecRegistry.descriptorFor('typed/json@1')?.dataType).toBe('pg/jsonb');
    expect(typedCodecRegistry.descriptorFor('typed/text@1')?.dataType).toBe('pg/text');
  });
});

describe('pack metadata', () => {
  test('identifies the pack for framework composition', () => {
    expect(typedPackMeta).toMatchObject({
      kind: 'extension',
      id: 'typed-json',
      familyId: 'sql',
      targetId: 'postgres',
    });
  });

  test('points the emitter at a codec-types entrypoint that this package actually exports', () => {
    const { package: pkg } = typedPackMeta.types.codecTypes.import;
    const subpath = `.${pkg.replace('prisma-orm-extension-typed-json', '')}`;

    expect(Object.keys((packageJson as { exports: Record<string, unknown> }).exports)).toContain(subpath);
  });

  test('the codec-types import names the package this package.json declares', () => {
    expect(typedPackMeta.types.codecTypes.import.package.startsWith(`${packageJson.name}/`)).toBe(true);
  });
});

describe('runtime descriptor', () => {
  test('exposes both codecs through the runtime codecs slot', () => {
    expect(typedRuntimeDescriptor.codecs().map((c) => c.codecId).sort()).toEqual(['typed/json@1', 'typed/text@1']);
  });

  test('binds to the postgres target', () => {
    expect(typedRuntimeDescriptor.create()).toEqual({ familyId: 'sql', targetId: 'postgres' });
  });
});

describe('control descriptor', () => {
  test('carries the pack metadata and binds to the postgres target', () => {
    expect(typedExtensionDescriptor).toMatchObject({ id: 'typed-json', types: typedPackMeta.types });
    expect(typedExtensionDescriptor.create()).toEqual({ familyId: 'sql', targetId: 'postgres' });
  });
});
