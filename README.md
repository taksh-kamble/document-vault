# Document Vault

A small, production-minded Document Vault backend API built with Bun, TypeScript, GraphQL Yoga, PostgreSQL, and Prisma.

Documents can be organized into collections, moved between collections, searched by title or content, filtered by collection or archived state, and paginated using cursor-based pagination.

## Tech Stack

* **Bun** — JavaScript/TypeScript runtime and package manager
* **TypeScript** — strict type checking
* **GraphQL Yoga** — GraphQL server
* **PostgreSQL 16** — relational database
* **Prisma 7** — ORM and database migrations
* **@prisma/adapter-pg** — PostgreSQL driver adapter
* **Docker Compose** — local PostgreSQL environment
* **Bun Test** — unit and integration tests

## Project Structure

```text
document-vault/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── db/
│   │   └── prisma.ts
│   ├── graphql/
│   │   ├── resolvers.ts
│   │   └── schema.graphql
│   ├── types/
│   │   └── context.ts
│   └── server.ts
├── tests/
│   ├── integration.test.ts
│   └── resolvers.test.ts
├── docker-compose.yml
├── prisma.config.ts
├── package.json
├── tsconfig.json
└── .env.example
```

Generated Prisma client files are intentionally excluded from Git and are recreated with `bun run gendb`.

## Prerequisites

* [Bun](https://bun.sh/)
* Docker Desktop
* Git

## Setup

Clone the repository and enter the project directory.

Create a `.env` file from the example:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Then run the required setup command:

```bash
docker compose up -d && bun install && bun run gendb && bun run dev
```

The PostgreSQL database will be available on port `5433`, and the GraphQL API will run on port `4000`.

GraphQL endpoint:

```text
http://localhost:4000/graphql
```

## Environment Variables

The project uses:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/document_vault"
```

The `.env` file is intentionally ignored by Git. Use `.env.example` as the template for local development.

## Database

PostgreSQL is provided through Docker Compose.

Start the database:

```bash
docker compose up -d
```

Stop it:

```bash
docker compose down
```

Database schema changes are managed exclusively through Prisma migrations.

Create and apply a development migration after changing `schema.prisma`:

```bash
bunx prisma migrate dev
```

Regenerate the Prisma client:

```bash
bun run gendb
```

The existing migration history is stored under:

```text
prisma/migrations/
```

## Running the API

```bash
bun run dev
```

The server starts on:

```text
http://localhost:4000/graphql
```

GraphQL Yoga provides the GraphQL endpoint and development interface.

## GraphQL API

### Queries

#### List collections

```graphql
query {
  collections {
    id
    name
    slug
    createdAt
  }
}
```

#### Get a collection with nested documents

```graphql
query {
  collection(id: "collection-id") {
    id
    name
    slug
    createdAt
    documents {
      id
      title
      content
      tags
      collectionId
      isArchived
      createdAt
    }
  }
}
```

#### List documents

```graphql
query {
  documents(take: 10) {
    documents {
      id
      title
      content
      tags
      collectionId
      isArchived
      createdAt
    }
    nextCursor
  }
}
```

Documents can be filtered by collection:

```graphql
query {
  documents(collectionId: "collection-id") {
    documents {
      id
      title
      content
      tags
      isArchived
    }
    nextCursor
  }
}
```

Search performs a substring match against document title or content:

```graphql
query {
  documents(search: "prisma") {
    documents {
      id
      title
      content
      tags
    }
    nextCursor
  }
}
```

Documents can also be filtered by archived state:

```graphql
query {
  documents(isArchived: false) {
    documents {
      id
      title
      isArchived
    }
    nextCursor
  }
}
```

Filters can be combined:

```graphql
query {
  documents(
    collectionId: "collection-id"
    search: "backend"
    isArchived: false
    take: 10
  ) {
    documents {
      id
      title
      content
      tags
      isArchived
    }
    nextCursor
  }
}
```

### Cursor-Based Pagination

The `documents` query supports cursor-based pagination through `take` and `cursor`.

First request:

```graphql
query {
  documents(take: 10) {
    documents {
      id
      title
      createdAt
    }
    nextCursor
  }
}
```

If `nextCursor` is returned, pass it to the next request:

```graphql
query {
  documents(
    take: 10
    cursor: "previous-next-cursor"
  ) {
    documents {
      id
      title
      createdAt
    }
    nextCursor
  }
}
```

This avoids relying on offset-based pagination as the document collection grows.

## Mutations

### Create a collection

```graphql
mutation {
  createCollection(
    name: "Engineering"
    slug: "engineering"
  ) {
    id
    name
    slug
    createdAt
  }
}
```

### Create a document

```graphql
mutation {
  createDocument(
    title: "Prisma Notes"
    content: "Notes about Prisma and PostgreSQL"
    tags: ["prisma", "postgresql"]
    collectionId: "collection-id"
  ) {
    id
    title
    content
    tags
    collectionId
    isArchived
    createdAt
  }
}
```

### Update a document

Only supplied fields are updated.

```graphql
mutation {
  updateDocument(
    id: "document-id"
    title: "Updated Prisma Notes"
    isArchived: true
  ) {
    id
    title
    isArchived
  }
}
```

### Delete a document

```graphql
mutation {
  deleteDocument(id: "document-id")
}
```

### Move a document

```graphql
mutation {
  moveDocument(
    id: "document-id"
    collectionId: "new-collection-id"
  ) {
    id
    title
    collectionId
  }
}
```

## Validation and Error Handling

The API validates user input at the resolver boundary.

It rejects:

* Empty collection names
* Empty document titles
* Empty document content
* Malformed collection slugs

Invalid input is returned as GraphQL errors rather than being allowed to become unhandled server errors.

Database relationships are also enforced through the Prisma schema. Documents belong to a collection, and deleting a collection cascades to its associated documents.

## Testing

Run the complete test suite:

```bash
bun run test
```

The test suite contains:

### Resolver unit tests

Validation behavior is tested independently from the database, including:

* Empty collection names
* Invalid slugs
* Empty document titles
* Empty document content

### Integration test

The integration test runs against the PostgreSQL database provided by Docker Compose and verifies actual collection creation and retrieval through Prisma.

Start PostgreSQL before running integration tests:

```bash
docker compose up -d
```

Then:

```bash
bun run test
```

## Type Checking

Run TypeScript's strict type checking:

```bash
bun run typecheck
```

The project is configured to use strict TypeScript with no `any` types.

## Available Scripts

| Command                   | Purpose                              |
| ------------------------- | ------------------------------------ |
| `bun run dev`             | Start the GraphQL API                |
| `bun run test`            | Run unit and integration tests       |
| `bun run typecheck`       | Run TypeScript type checking         |
| `bun run gendb`           | Generate the Prisma client           |
| `bunx prisma migrate dev` | Create/apply a development migration |

## Design Decisions and Tradeoffs

The implementation intentionally keeps the architecture small and focused on the assignment requirements.

### Schema-first GraphQL

The GraphQL schema is defined separately in `src/graphql/schema.graphql`, with resolver implementations kept in `src/graphql/resolvers.ts`. This keeps the API contract explicit and makes the GraphQL layer easy to inspect independently from the database layer.

### Prisma migrations

All database schema changes are represented through Prisma migrations rather than manually maintained SQL. This keeps the Prisma schema, migration history, and generated client aligned.

### Cursor pagination

Document pagination uses a cursor and `take` rather than offset pagination. This provides a better foundation for pagination as the dataset grows and avoids the drawbacks of large offsets.

### PostgreSQL through Docker

Docker Compose provides a reproducible local PostgreSQL environment without requiring developers to install PostgreSQL directly on their machines.

### No unnecessary infrastructure

Authentication, authorization, caching, Redis, federation, deployment, and other infrastructure are intentionally excluded because they are outside the assignment scope.

## Possible Extensions

If this service needed to grow beyond the take-home scope, I would consider:

* Authentication and authorization around collections/documents
* More robust cursor encoding and stable pagination ordering
* Database indexes optimized for search/filter workloads
* PostgreSQL full-text search for larger document collections
* Request-level logging and structured error handling
* API-level input validation shared across resolvers
* Pagination metadata such as `hasNextPage`
* Integration and end-to-end tests covering the complete GraphQL API

These would be introduced based on actual product requirements and traffic rather than adding infrastructure prematurely.
