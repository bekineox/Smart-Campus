-- Enable pg_trgm for fast similarity and ILIKE duplicate matching (supported on Neon & Postgres 12+)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Trigram GIN indexes for title and location similarity queries
CREATE INDEX IF NOT EXISTS "Issue_title_trgm_idx"
  ON "Issue" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Issue_location_trgm_idx"
  ON "Issue" USING GIN ("location" gin_trgm_ops);

-- Full-text search GIN index across title, description, and location
CREATE INDEX IF NOT EXISTS "Issue_fts_idx"
  ON "Issue" USING GIN (
    to_tsvector(
      'english',
      coalesce("title", '') || ' ' || coalesce("description", '') || ' ' || coalesce("location", '')
    )
  );
