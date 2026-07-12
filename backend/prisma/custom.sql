-- Enable extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Create sequence for asset tag
CREATE SEQUENCE IF NOT EXISTS asset_tag_seq START WITH 1 INCREMENT BY 1;

-- Add trgm index for fuzzy search
CREATE INDEX IF NOT EXISTS asset_search_trgm_idx ON "Asset" USING gin (("assetTag" || ' ' || COALESCE("serialNumber", '') || ' ' || name) gin_trgm_ops);

-- Add booking exclude constraint to prevent overlapping
-- Note: Make sure the "Booking" table already exists before running this.
ALTER TABLE "Booking" DROP CONSTRAINT IF EXISTS no_overlap;
ALTER TABLE "Booking" ADD CONSTRAINT no_overlap
  EXCLUDE USING gist ("resourceAssetId" WITH =, tsrange("startTime", "endTime") WITH &&)
  WHERE (status IN ('Upcoming','Ongoing'));
