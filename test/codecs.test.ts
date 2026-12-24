import { describe, expect, test } from 'vitest';
import {
  TYPED_JSON_CODEC_ID,
  TYPED_TEXT_CODEC_ID,
  typedJson,
  typedJsonDescriptor,
  typedText,
  typedTextDescriptor,
} from '../src/core/typed-codecs.js';

const ctx = {} as never;

/** Builds a codec the way the runtime does: from stored params alone. */
const jsonCodec = (tsType = 'PrismaJson.Settings') => typedJsonDescriptor.factory({ tsType })(ctx);
const textCodec = (tsType = "'a' | 'b'") => typedTextDescriptor.factory({ tsType })(ctx);

describe('typed/json@1 is a passthrough over jsonb', () => {
  test('toWire serialises to a JSON string', async () => {
    await expect(jsonCodec().toWire({ a: 1, b: ['x'] }, ctx)).resolves.toBe('{"a":1,"b":["x"]}');
  });

  test('fromWire parses a JSON string', async () => {
    await expect(jsonCodec().fromWire('{"a":1}', ctx)).resolves.toEqual({ a: 1 });
  });

  test('fromWire accepts an already-parsed value, as a jsonb driver returns', async () => {
    await expect(jsonCodec().fromWire({ a: 1 }, ctx)).resolves.toEqual({ a: 1 });
  });

  test('toDataTypeValue and fromDataTypeValue are identity: the lossless JSON path has nothing to do', () => {
    const codec = jsonCodec();
    const value = { nested: { deep: [1, 2, 3] } };
    const stored = codec.toDataTypeValue(value);
    expect(stored.value).toBe(value);
    expect(codec.fromDataTypeValue(stored)).toBe(value);
  });

  test('never validates: a value the declared type would forbid passes through untouched', async () => {
    // The type is PrismaJson.Settings; the value is nothing of the sort. That is by design: this is
    // the no-behaviour-change guarantee for rows that predate any type annotation.
    const codec = jsonCodec();
    const wire = await codec.toWire({ theme: 'neon', legacy: true } as never, ctx);
    await expect(codec.fromWire(wire, ctx)).resolves.toEqual({ theme: 'neon', legacy: true });
  });
});

describe('typed/text@1 is a passthrough over text', () => {
  test('toWire and fromWire return the string unchanged', async () => {
    const codec = textCodec();
    await expect(codec.toWire('draft', ctx)).resolves.toBe('draft');
    await expect(codec.fromWire('draft', ctx)).resolves.toBe('draft');
  });

  test('toDataTypeValue and fromDataTypeValue are identity', () => {
    const codec = textCodec();
    const stored = codec.toDataTypeValue('x');
    expect(stored.value).toBe('x');
    expect(codec.fromDataTypeValue(stored)).toBe('x');
  });

  test('never validates: a member outside the declared union passes through', async () => {
    await expect(textCodec("'a' | 'b'").fromWire('z', ctx)).resolves.toBe('z');
  });
});

describe('the descriptors identify themselves and render the type verbatim', () => {
  test('ids and data types', () => {
    expect(typedJsonDescriptor.codecId).toBe(TYPED_JSON_CODEC_ID);
    expect(typedJsonDescriptor.dataType).toBe('pg/jsonb');
    expect(typedTextDescriptor.codecId).toBe(TYPED_TEXT_CODEC_ID);
    expect(typedTextDescriptor.dataType).toBe('pg/text');
  });

  test('typed/text@1 carries the same traits as the built-in pg/text@1, so string operations keep working', () => {
    expect(typedTextDescriptor.traits).toEqual(['equality', 'order', 'textual']);
    expect(typedJsonDescriptor.traits).toEqual(['equality']);
  });

  test('renderOutputType prints the stored expression exactly', () => {
    expect(typedJsonDescriptor.renderOutputType({ tsType: 'PrismaJson.Settings' })).toBe('PrismaJson.Settings');
    expect(typedTextDescriptor.renderOutputType({ tsType: "'draft' | 'published'" })).toBe("'draft' | 'published'");
  });

  test('renderInputType prints it too, so the client checks what an app writes', () => {
    expect(typedJsonDescriptor.renderInputType({ tsType: 'PrismaJson.Settings' })).toBe('PrismaJson.Settings');
    expect(typedTextDescriptor.renderInputType({ tsType: "'draft' | 'published'" })).toBe("'draft' | 'published'");
  });
});

describe('the column helpers', () => {
  test('typedJson stores the trimmed expression as tsType', () => {
    const spec = typedJson<{ a: string }>(' { a: string } ');
    expect(spec.codecId).toBe(TYPED_JSON_CODEC_ID);
    expect(spec.typeParams).toEqual({ tsType: '{ a: string }' });
  });

  test('typedText stores the expression as tsType', () => {
    const spec = typedText<'a' | 'b'>("'a' | 'b'");
    expect(spec.codecId).toBe(TYPED_TEXT_CODEC_ID);
    expect(spec.typeParams).toEqual({ tsType: "'a' | 'b'" });
  });

  test('both refuse an expression that would corrupt contract.d.ts, at the call site', () => {
    expect(() => typedJson('string; oops')).toThrow(/typedJson\(tsType\)/);
    expect(() => typedText('')).toThrow(/typedText\(tsType\)/);
  });

  test('the helper-built codec and the params-built codec behave identically', async () => {
    const fromHelper = typedJson<{ a: number }>('{ a: number }').codecFactory(ctx);
    const fromParams = jsonCodec('{ a: number }');
    const wire = await fromHelper.toWire({ a: 1 }, ctx);
    await expect(fromParams.fromWire(wire, ctx)).resolves.toEqual({ a: 1 });
  });
});
