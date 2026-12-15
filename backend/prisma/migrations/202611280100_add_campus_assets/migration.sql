-- CreateTable
CREATE TABLE "CampusAsset" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "building" TEXT NOT NULL,
    "room" TEXT NOT NULL,
    "assetLabel" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampusAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CampusAsset_assetId_key" ON "CampusAsset"("assetId");

-- CreateIndex
CREATE INDEX "CampusAsset_building_idx" ON "CampusAsset"("building");

-- CreateIndex
CREATE INDEX "CampusAsset_category_idx" ON "CampusAsset"("category");

-- AddForeignKey
ALTER TABLE "CampusAsset" ADD CONSTRAINT "CampusAsset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed default campus asset presets idempotently
INSERT INTO "CampusAsset" ("id", "assetId", "building", "room", "assetLabel", "category", "latitude", "longitude", "isDefault", "createdAt", "updatedAt")
VALUES
  ('preset-lib-3f-ac', 'ASSET-LIB-3F-AC', 'Main Library', '3rd Floor Study Wing (AC Zone)', 'HVAC / AC Unit', 'ELECTRICITY', 9.0352, 38.7614, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-sci-204', 'ASSET-SCI-204', 'Science Building', '2nd Floor, Lab 204', 'Lab Projector & Power Panel', 'CLASSROOM', 9.0348, 38.7621, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-dorma-2f', 'ASSET-DORMA-2F', 'Dormitory Block A', '2nd Floor West Restrooms', 'Supply Line & Restroom Fixtures', 'WATER', 9.0361, 38.7602, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-dormb-light', 'ASSET-DORMB-LIGHT', 'Dormitory Block B', '1st Floor Main Corridor', 'Corridor Lighting & Outlets', 'DORMITORY', 9.0365, 38.7598, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-caf-hvac', 'ASSET-CAF-HVAC', 'Central Cafeteria', 'Kitchen Hood & Serving Hall', 'Exhaust Hood & Cold Storage', 'CAFETERIA', 9.0342, 38.7609, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-gate3-light', 'ASSET-GATE3-LIGHT', 'Gate 3 Entrance', 'Main Walkway & Security Post', 'Streetlight Pole & Access Gate', 'ENVIRONMENT', 9.0335, 38.7630, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-gen-01', 'ASSET-GEN-01', 'Utility Plant', 'Main Standby Generator Bay', 'Backup Generator #1', 'ELECTRICITY', 9.0339, 38.7591, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('preset-sec-main', 'ASSET-SEC-MAIN', 'Administration Gate', 'Turnstile & Camera Post', 'Access Control Reader', 'SECURITY', 9.0346, 38.7626, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("assetId") DO NOTHING;
