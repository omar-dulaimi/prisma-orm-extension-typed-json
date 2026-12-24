import { defineContract, postgres16, postgresDriver, rel } from '@prisma/orm-postgres/contract-builder';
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
  ({ field, gen, model, type }) => {
    const Team = model('Team', {
      fields: {
        id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
        name: field.column(type.String()),
      },
    });
    const Account = model('Account', {
      fields: {
        id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
        teamId: field.column(type.UuidString()),
        email: field.column(type.String()).unique(),
        settings: field.column(typedJson<PrismaJson.Settings>('PrismaJson.Settings')),
        note: field.column(typedJson<string>('string')),
        status: field.column(typedText<Status>("'draft' | 'published'")),
      },
      relations: { team: rel.belongsTo(Team, { from: 'teamId', to: 'id' }) },
    });
    return { models: { Team: Team.relations({ accounts: rel.hasMany(Account, { by: 'teamId' }) }), Account } };
  },
);
