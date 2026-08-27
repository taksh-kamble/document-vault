// import type { Context } from "../types/context";

// export const resolvers = {
//   Query: {
//     collections: async (_parent: unknown, _args: unknown, context: Context) => {
//       return context.prisma.collection.findMany({
//         orderBy: {
//           createdAt: "desc",
//         },
//       });
//     },

//     collection: async (
//       _parent: unknown,
//       args: { id: string },
//       context: Context,
//     ) => {
//       return context.prisma.collection.findUnique({
//         where: {
//           id: args.id,
//         },
//       });
//     },

//     documents: async () => {
//       return {
//         documents: [],
//         nextCursor: null,
//       };
//     },
//   },

//   Mutation: {
//     createCollection: async () => {
//       throw new Error("Not implemented");
//     },

//     createDocument: async () => {
//       throw new Error("Not implemented");
//     },

//     updateDocument: async () => {
//       throw new Error("Not implemented");
//     },

//     deleteDocument: async () => {
//       throw new Error("Not implemented");
//     },

//     moveDocument: async () => {
//       throw new Error("Not implemented");
//     },
//   },

//   Collection: {
//     documents: async (
//       parent: { id: string },
//       _args: unknown,
//       context: Context,
//     ) => {
//       return context.prisma.document.findMany({
//         where: {
//           collectionId: parent.id,
//         },
//         orderBy: {
//           createdAt: "desc",
//         },
//       });
//     },
//   },
// };

import type { Context } from "../types/context";

type DocumentArgs = {
  collectionId?: string;
  search?: string;
  isArchived?: boolean;
  take?: number;
  cursor?: string;
};

type CreateCollectionArgs = {
  name: string;
  slug: string;
};

type CreateDocumentArgs = {
  title: string;
  content: string;
  tags: string[];
  collectionId: string;
};

type UpdateDocumentArgs = {
  id: string;
  title?: string;
  content?: string;
  tags?: string[];
  isArchived?: boolean;
};

type MoveDocumentArgs = {
  id: string;
  collectionId: string;
};

type IdArgs = {
  id: string;
};

function validateNonEmpty(value: string, field: string): void {
  if (!value.trim()) {
    throw new Error(`${field} cannot be empty`);
  }
}

function validateSlug(slug: string): void {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(
      "Invalid slug. Use lowercase letters, numbers, and single hyphens.",
    );
  }
}

export const resolvers = {
  Query: {
    collections: async (
      _parent: unknown,
      _args: unknown,
      context: Context,
    ) => {
      return context.prisma.collection.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });
    },

    collection: async (
      _parent: unknown,
      args: IdArgs,
      context: Context,
    ) => {
      return context.prisma.collection.findUnique({
        where: {
          id: args.id,
        },
      });
    },

    documents: async (
      _parent: unknown,
      args: DocumentArgs,
      context: Context,
    ) => {
      const take = Math.min(Math.max(args.take ?? 10, 1), 50);

      const where = {
        ...(args.collectionId
          ? {
              collectionId: args.collectionId,
            }
          : {}),

        ...(args.isArchived !== undefined
          ? {
              isArchived: args.isArchived,
            }
          : {}),

        ...(args.search?.trim()
          ? {
              OR: [
                {
                  title: {
                    contains: args.search.trim(),
                    mode: "insensitive" as const,
                  },
                },
                {
                  content: {
                    contains: args.search.trim(),
                    mode: "insensitive" as const,
                  },
                },
              ],
            }
          : {}),
      };

      const documents = await context.prisma.document.findMany({
        where,
        orderBy: {
          id: "asc",
        },
        take: take + 1,
        ...(args.cursor
          ? {
              skip: 1,
              cursor: {
                id: args.cursor,
              },
            }
          : {}),
      });

      const hasNextPage = documents.length > take;

      const result = hasNextPage ? documents.slice(0, take) : documents;

      return {
        documents: result,
        nextCursor:
          hasNextPage && result.length > 0
            ? result[result.length - 1].id
            : null,
      };
    },
  },

  Mutation: {
    createCollection: async (
      _parent: unknown,
      args: CreateCollectionArgs,
      context: Context,
    ) => {
      validateNonEmpty(args.name, "Collection name");
      validateNonEmpty(args.slug, "Collection slug");
      validateSlug(args.slug);

      return context.prisma.collection.create({
        data: {
          name: args.name.trim(),
          slug: args.slug.trim(),
        },
      });
    },

    createDocument: async (
      _parent: unknown,
      args: CreateDocumentArgs,
      context: Context,
    ) => {
      validateNonEmpty(args.title, "Document title");
      validateNonEmpty(args.content, "Document content");

      const collection = await context.prisma.collection.findUnique({
        where: {
          id: args.collectionId,
        },
      });

      if (!collection) {
        throw new Error("Collection not found");
      }

      return context.prisma.document.create({
        data: {
          title: args.title.trim(),
          content: args.content.trim(),
          tags: args.tags,
          collectionId: args.collectionId,
        },
      });
    },

    updateDocument: async (
      _parent: unknown,
      args: UpdateDocumentArgs,
      context: Context,
    ) => {
      const existing = await context.prisma.document.findUnique({
        where: {
          id: args.id,
        },
      });

      if (!existing) {
        throw new Error("Document not found");
      }

      if (args.title !== undefined) {
        validateNonEmpty(args.title, "Document title");
      }

      if (args.content !== undefined) {
        validateNonEmpty(args.content, "Document content");
      }

      return context.prisma.document.update({
        where: {
          id: args.id,
        },
        data: {
          ...(args.title !== undefined
            ? {
                title: args.title.trim(),
              }
            : {}),
          ...(args.content !== undefined
            ? {
                content: args.content.trim(),
              }
            : {}),
          ...(args.tags !== undefined
            ? {
                tags: args.tags,
              }
            : {}),
          ...(args.isArchived !== undefined
            ? {
                isArchived: args.isArchived,
              }
            : {}),
        },
      });
    },

    deleteDocument: async (
      _parent: unknown,
      args: IdArgs,
      context: Context,
    ) => {
      const existing = await context.prisma.document.findUnique({
        where: {
          id: args.id,
        },
      });

      if (!existing) {
        throw new Error("Document not found");
      }

      await context.prisma.document.delete({
        where: {
          id: args.id,
        },
      });

      return true;
    },

    moveDocument: async (
      _parent: unknown,
      args: MoveDocumentArgs,
      context: Context,
    ) => {
      const document = await context.prisma.document.findUnique({
        where: {
          id: args.id,
        },
      });

      if (!document) {
        throw new Error("Document not found");
      }

      const collection = await context.prisma.collection.findUnique({
        where: {
          id: args.collectionId,
        },
      });

      if (!collection) {
        throw new Error("Collection not found");
      }

      return context.prisma.document.update({
        where: {
          id: args.id,
        },
        data: {
          collectionId: args.collectionId,
        },
      });
    },
  },

  Collection: {
    documents: async (
      parent: { id: string },
      _args: unknown,
      context: Context,
    ) => {
      return context.prisma.document.findMany({
        where: {
          collectionId: parent.id,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    },
  },
};