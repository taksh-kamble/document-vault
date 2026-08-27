import { describe, expect, test } from "bun:test";
import { resolvers } from "../src/graphql/resolvers";

describe("resolver validation", () => {
  test("rejects an empty collection name", async () => {
    const context = {
      prisma: {
        collection: {
          create: async () => {
            throw new Error("Should not be called");
          },
        },
      },
    } as never;

    await expect(
      resolvers.Mutation.createCollection(
        {},
        {
          name: "   ",
          slug: "valid-slug",
        },
        context,
      ),
    ).rejects.toThrow("Collection name cannot be empty");
  });

  test("rejects an invalid slug", async () => {
    const context = {
      prisma: {
        collection: {
          create: async () => {
            throw new Error("Should not be called");
          },
        },
      },
    } as never;

    await expect(
      resolvers.Mutation.createCollection(
        {},
        {
          name: "Programming",
          slug: "Invalid Slug!",
        },
        context,
      ),
    ).rejects.toThrow("Invalid slug");
  });

  test("rejects an empty document title", async () => {
    const context = {} as never;

    await expect(
      resolvers.Mutation.createDocument(
        {},
        {
          title: "   ",
          content: "Some content",
          tags: [],
          collectionId: "collection-id",
        },
        context,
      ),
    ).rejects.toThrow("Document title cannot be empty");
  });

  test("rejects empty document content", async () => {
    const context = {} as never;

    await expect(
      resolvers.Mutation.createDocument(
        {},
        {
          title: "Valid title",
          content: "   ",
          tags: [],
          collectionId: "collection-id",
        },
        context,
      ),
    ).rejects.toThrow("Document content cannot be empty");
  });
});