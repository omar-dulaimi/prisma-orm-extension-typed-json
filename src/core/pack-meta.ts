/**
 * Pack metadata: the framework-composition entry point.
 *
 * `types.codecTypes.import` tells the emitter where to import `CodecTypes` from when it writes
 * `contract.d.ts`. There are no PSL type constructors: since Prisma 8.0, a constructor can set only
 * parameters of its database type, and `tsType` is a parameter of the codec.
 */
import type { CodecTypes } from '../types/codec-types.js';
import { typedCodecRegistry } from './registry.js';

const typedPackMetaBase = {
  kind: 'extension',
  id: 'typed-json',
  familyId: 'sql',
  targetId: 'postgres',
  version: '0.1.0',
  capabilities: {},
  types: {
    codecTypes: {
      codecDescriptors: Array.from(typedCodecRegistry.values()),
      import: {
        package: 'prisma-orm-extension-typed-json/codec-types',
        named: 'CodecTypes',
        alias: 'TypedJsonTypes',
      },
    },
  },
} as const;

/**
 * Public pack metadata. The phantom `__codecTypes` field threads the codec-types map's literal type
 * into the pack ref for contract-builder generics; it is never read at runtime.
 */
export const typedPackMeta: typeof typedPackMetaBase & {
  readonly __codecTypes?: CodecTypes;
} = typedPackMetaBase;
