BEGIN;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "homepage";

-- CreateEnum
CREATE TYPE "homepage"."homepage_locale" AS ENUM ('en', 'uk');

-- CreateTable
CREATE TABLE "homepage"."homepage_contents" (
    "id" UUID NOT NULL,
    "locale" "homepage"."homepage_locale" NOT NULL,
    "blocks" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "homepage_contents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "homepage_contents_locale_key" ON "homepage"."homepage_contents"("locale");

COMMIT;
