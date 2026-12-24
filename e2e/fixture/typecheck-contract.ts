/**
 * The type-level claim, checked by tsc rather than by reading the generated file.
 *
 * Every `@ts-expect-error` below is a negative control: if the emitted type ever widened to `any`
 * or `unknown`, the line under it would compile, the directive would be unused, and tsc would fail
 * this file. So a green run proves the types are real, for the values the client returns and for the
 * values it accepts.
 */
import type postgres from '@prisma/orm-postgres/runtime';
import type { Contract, FieldOutputTypes } from './src/prisma/contract.d';

type Settings = FieldOutputTypes['public']['Account']['settings'];
type Status = FieldOutputTypes['public']['Account']['status'];

const ok: Settings = { theme: 'dark', tags: ['a'] };
const okStatus: Status = 'published';

// @ts-expect-error 'neon' is not a member of the theme union
const badTheme: Settings = { theme: 'neon', tags: [] };
// @ts-expect-error tags is required
const missingTags: Settings = { theme: 'light' };
// @ts-expect-error 'archived' is outside the declared literal union
const badStatus: Status = 'archived';

// The emitted type and the user's global declaration are the same type, both directions.
const viaNamespace: PrismaJson.Settings = ok;
const backAgain: Settings = viaNamespace;

// Writes go through the client, because it types them separately from reads. Never called.
type Accounts = ReturnType<typeof postgres<Contract>>['orm']['public']['Account'];
const writes = async (accounts: Accounts) => {
  const row = { teamId: 't', email: 'e', note: 'n', settings: ok, status: okStatus };
  await accounts.create(row);
  // @ts-expect-error 'neon' is not a member of the theme union
  await accounts.create({ ...row, settings: { theme: 'neon', tags: [] } });
  // @ts-expect-error 'archived' is outside the declared literal union
  await accounts.create({ ...row, status: 'archived' });

  const one = accounts.where({ id: 'x' });
  await one.updateFirst({ settings: ok, status: okStatus });
  // @ts-expect-error tags is required
  await one.updateFirst({ settings: { theme: 'light' } });
  // @ts-expect-error 'archived' is outside the declared literal union
  await one.updateFirst({ status: 'archived' });
};

export { ok, okStatus, badTheme, missingTags, badStatus, viaNamespace, backAgain, writes };
