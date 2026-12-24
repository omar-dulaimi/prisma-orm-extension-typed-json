# prisma-orm-extension-typed-json

[![CI](https://github.com/omar-dulaimi/prisma-orm-extension-typed-json/actions/workflows/ci.yml/badge.svg)](https://github.com/omar-dulaimi/prisma-orm-extension-typed-json/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/prisma-orm-extension-typed-json.svg)](https://www.npmjs.com/package/prisma-orm-extension-typed-json)

Typed JSON and typed text columns for Prisma 8, with no validator and no runtime cost: a
[Prisma 8 extension](https://www.prisma.io/docs/orm/v8/extensions/using-extensions) implementing the
`typed/json@1` and `typed/text@1` codecs.

An extension is a package that adds a database capability Prisma 8 does not have out of the box, while
keeping the Prisma 8 experience: typed schema declarations, generated TypeScript, migration support, and
query helpers that feel native to your app. This one adds what
[prisma-json-types-generator](https://github.com/arthurfiorette/prisma-json-types-generator) gave Prisma
4 to 7: a `jsonb` column whose TypeScript type is whatever you say it is, and a `text` column narrowed
to a literal union. The type is compile-time only. Values pass through unchanged, rows written before
the type existed keep reading, and nothing is installed or validated.

```ts
// Your existing PrismaJson namespace file works as-is.
declare global {
  namespace PrismaJson {
    interface Settings { theme: 'light' | 'dark'; tags: string[] }
  }
}

Account: model('Account', {
  fields: {
    id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
    settings: field.column(typedJson<PrismaJson.Settings>('PrismaJson.Settings')),
    status: field.column(typedText<'draft' | 'published'>("'draft' | 'published'")),
  },
}),
```

The string is the TypeScript type expression, printed verbatim into the emitted `contract.d.ts`. The
type parameter is the same type for the no-emit path. Keep the two in agreement; the package keeps the
string safe (single line, balanced brackets, no stray `;`) and fails at the call site otherwise.

The type applies on both sides of the client: `create` and `update` inputs for the column are checked
against it, and rows come back narrowed to it. What never happens is a runtime check, so data that
bypasses TypeScript (an old row, an `as never`, a raw SQL write) is stored and returned as-is.

If you want the column validated at runtime as well, that is a different codec:
[prisma-orm-extension-zod-json](https://github.com/omar-dulaimi/prisma-orm-extension-zod-json)
validates on write and read from a zod schema.

## 1. Install the package

```sh
npm install prisma-orm-extension-typed-json
```

In a project without Prisma 8 yet, install Prisma's packages too:

```sh
npm install @prisma/orm-postgres@^8.0.1 @prisma/orm-framework@^8.0.1 @prisma/orm-family-sql@^8.0.1 @prisma/orm-target-postgres@^8.0.1 @prisma/orm-toolchain@^8.0.1 pg@^8.22.0
npm install -D prisma@^8.0.1 @types/pg
```

No validator library is pulled in. `@prisma/orm-postgres` is the Prisma 8 facade your app talks to,
the other `@prisma/orm-*` packages are the ones it is built from, and `prisma` is the unified CLI,
which also provides `definePrismaConfig` for `prisma.config.ts`. Keep all of Prisma's packages on the
same release.

## 2. Register it in the config

Prisma 8 uses this registration when it emits your contract and plans migrations:

```ts
// prisma.config.ts
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { typedExtensionDescriptor } from 'prisma-orm-extension-typed-json/control';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.ts',
    extensions: [typedExtensionDescriptor],
    db: { connection: process.env.DATABASE_URL! },
  }),
});
```

## 3. Register it on the client

Prisma 8 uses this registration when your app runs queries. Pass your emitted `Contract` type
to `contractFromJson` so the client is fully typed, not `unknown`:

```ts
// src/prisma/db.ts
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { typedRuntimeDescriptor } from 'prisma-orm-extension-typed-json/runtime';
import type { Contract } from './contract.d';
import contractJson from './contract.json' with { type: 'json' };

const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({ contract, url, extensions: [typedRuntimeDescriptor] });
```

## 4. Use it in your contract

These columns need a contract written with the TypeScript builder. Add the pack to the first argument,
under its id `'typed-json'`, and declare columns with `typedJson` and `typedText`:

```ts
import { defineContract, postgres18, postgresDriver } from '@prisma/orm-postgres/contract-builder';
import { typedJson, typedText } from 'prisma-orm-extension-typed-json/column-types';
import typedPack from 'prisma-orm-extension-typed-json/pack';

// The PostgreSQL version your app runs on: postgres15 to postgres18.
const requiredCapabilities = [...postgres18, ...postgresDriver];

export const contract = defineContract(
  { requiredCapabilities, extensions: { 'typed-json': typedPack } },
  ({ field, gen, model, type }) => ({
    models: {
      Account: model('Account', {
        fields: {
          id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
          settings: field.column(typedJson<PrismaJson.Settings>('PrismaJson.Settings')),
          status: field.column(typedText<'draft' | 'published'>("'draft' | 'published'")),
        },
      }),
    },
  }),
);
```

The emitted `contract.d.ts` has:

```ts
readonly settings: PrismaJson.Settings;
readonly status: 'draft' | 'published';
```

A `.prisma` contract cannot declare them on Prisma 8.0: a type constructor there can only set
parameters of the database type, and the TypeScript expression is not one. The `typed.Json(...)` and
`typed.Text(...)` constructors of the release-candidate versions are therefore gone.

## 5. Apply and query

```sh
npx prisma contract emit
npx prisma db init
```

`contract emit` stores the type expression in `contract.json` and prints it into `contract.d.ts`.
`db init` (or `db update` on an existing database) creates a plain `jsonb` or `text` column. From
there the client returns the narrowed types and stores whatever you write, and a missing registration
surfaces as a clear error naming what is absent, not silent misbehaviour.

For all of this inside a runnable app, see
[prisma-orm-extension-typed-json-example](https://github.com/omar-dulaimi/prisma-orm-extension-typed-json-example):
a small preferences service with a typed settings column, a literal-union status, a discriminated-union
payload, an HTTP boundary that validates, and the psql experiment that shows where the type stops. It is
written for Prisma `8.0.0-rc.5`, so its setup differs from the steps above.

## Migrating from prisma-json-types-generator

Prisma 8 has no generated client to patch and no generator hook, so the generator itself cannot run
there. The idea survives, in a contract written with the TypeScript builder. If your schema is a
`.prisma` file, that contract has to move to TypeScript first.

| prisma-json-types-generator | this package |
| --- | --- |
| `/// [Settings]` on a `Json` field | `typedJson<PrismaJson.Settings>('PrismaJson.Settings')` |
| `/// !['draft' \| 'published']` on a `String` field | `typedText<'draft' \| 'published'>("'draft' \| 'published'")` |
| `declare global { namespace PrismaJson { ... } }` | unchanged, keep the file |
| types only, no runtime validation | the same |

Two differences to know about. The type reference is a string now, because it has to travel through
`contract.json`; the `PrismaJson.` prefix is a convention you keep, not something the package requires.
And the storage type is explicit: `typedJson` is `jsonb`. A column that was native `json` (not `jsonb`)
shows up as a type change in your first migration plan.

## What this is not

It does not validate. A value the type forbids is stored and read back exactly as written, which is
the point: it matches how prisma-json-types-generator behaved, and it means switching a column to a
typed one never changes what existing rows return. When you want the database boundary enforced,
reach for a validator codec instead.

## Versioning and status

Versions mirror the Prisma release this package targets: `prisma-orm-extension-typed-json@8.0.1` is
built and tested on Prisma `8.0.1`. It accepts later Prisma 8 releases too (`^8.0.1`). For a Prisma 8
release candidate, install the version of this package with the same number, such as `8.0.0-rc.5`.
