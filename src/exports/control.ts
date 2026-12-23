/**
 * Control-plane extension descriptor.
 *
 * Nothing to install: `jsonb` and `text` are built-in Postgres types, and the stored `tsType` affects
 * only the emitted TypeScript, never DDL. Lives at the control entrypoint so `src/core/**` stays free
 * of migration-plane imports.
 */

import type { SqlControlExtensionDescriptor } from '@prisma/orm-family-sql/family/control';
import { typedPackMeta } from '../core/pack-meta.js';

export const typedExtensionDescriptor: SqlControlExtensionDescriptor<'postgres'> = {
  ...typedPackMeta,
  create: () => ({
    familyId: 'sql' as const,
    targetId: 'postgres' as const,
  }),
};

export default typedExtensionDescriptor;
