/**
 * The type-level claim, checked by tsc rather than by reading the generated file.
 *
 * Every `@ts-expect-error` below is a negative control: if the emitted type ever widened to `any`
 * or `unknown`, the line under it would compile, the directive would be unused, and tsc would fail
 * this file. So a green run proves the types are real.
 */
import type { FieldOutputTypes } from './src/prisma/contract.d';

type TsSettings = FieldOutputTypes['public']['Account']['settings'];
type TsStatus = FieldOutputTypes['public']['Account']['status'];

const tsOk: TsSettings = { theme: 'dark', tags: ['a'] };
const tsStatus: TsStatus = 'published';

// @ts-expect-error 'neon' is not a member of the theme union
const tsBadTheme: TsSettings = { theme: 'neon', tags: [] };
// @ts-expect-error tags is required
const tsMissingTags: TsSettings = { theme: 'light' };
// @ts-expect-error 'archived' is outside the declared literal union
const tsBadStatus: TsStatus = 'archived';

// The emitted type and the user's global declaration are the same type, both directions.
const viaNamespace: PrismaJson.Settings = tsOk;
const backAgain: TsSettings = viaNamespace;

export { tsOk, tsStatus, tsBadTheme, tsMissingTags, tsBadStatus, viaNamespace, backAgain };
