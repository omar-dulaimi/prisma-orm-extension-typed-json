import { defineContract, postgres16, postgresDriver } from '@prisma/orm-postgres/contract-builder';
import { typedJson, typedText } from 'prisma-orm-extension-typed-json/column-types';
import typedPack from 'prisma-orm-extension-typed-json/pack';

export type Status = 'draft' | 'published';

export const contract = defineContract(
  {
    requiredCapabilities: [...postgres16, ...postgresDriver],
    // Registration 1 of 3: the contract plane.
    extensions: {
      'typed-json': typedPack,
    },
  },
  ({ field, gen, model, type }) => ({
    models: {
      Account: model('Account', {
        fields: {
          id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
          email: field.column(type.String()).unique(),
          settings: field.column(typedJson<PrismaJson.Settings>('PrismaJson.Settings')),
          status: field.column(typedText<Status>("'draft' | 'published'")),
        },
      }),
    },
  }),
);
