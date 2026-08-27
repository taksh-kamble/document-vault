import { createYoga, createSchema } from "graphql-yoga";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { resolvers } from "./graphql/resolvers";
import { prisma } from "./db/prisma";
import type { Context } from "./types/context";

const typeDefs = readFileSync(
  resolve(import.meta.dir, "graphql/schema.graphql"),
  "utf-8",
);

const schema = createSchema<Context>({
  typeDefs,
  resolvers,
});

const yoga = createYoga<Context>({
  schema,

  context: async () => ({
    prisma,
  }),
});

Bun.serve({
  port: 4000,

  async fetch(request) {
    return yoga.fetch(request);
  },
});

console.log("🚀 GraphQL server running at http://localhost:4000/graphql");