import { afterAll, describe, expect, test } from "bun:test";
import { prisma } from "../src/db/prisma";
import { resolvers } from "../src/graphql/resolvers";

describe("database integration", () => {
  test("creates and retrieves a collection", async () => {
    const context = {
      prisma,
    };

    const collection = await resolvers.Mutation.createCollection(
      {},
      {
        name: "Integration Test Collection",
        slug: `integration-test-${Date.now()}`,
      },
      context,
    );

    expect(collection.name).toBe("Integration Test Collection");

    const result = await resolvers.Query.collection(
      {},
      {
        id: collection.id,
      },
      context,
    );

    expect(result?.id).toBe(collection.id);
    expect(result?.slug).toBe(collection.slug);
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});