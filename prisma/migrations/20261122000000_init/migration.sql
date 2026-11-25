-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PLAYER', 'ADMIN');

-- CreateTable
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "registered_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_bests" (
    "id" SERIAL NOT NULL,
    "player_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "level_id" TEXT,
    "metrics" JSONB NOT NULL,
    "achieved_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "personal_bests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "levels" (
    "game_id" TEXT NOT NULL,
    "level_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "difficulty" INTEGER NOT NULL,
    "published" BOOLEAN NOT NULL,
    "content" JSONB NOT NULL,
    "revision" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "levels_pkey" PRIMARY KEY ("game_id","level_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "players_email_key" ON "players"("email");

-- CreateIndex
CREATE UNIQUE INDEX "players_username_key" ON "players"("username");

-- CreateIndex
CREATE INDEX "personal_bests_player_id_game_id_idx" ON "personal_bests"("player_id", "game_id");

-- CreateIndex
CREATE INDEX "personal_bests_game_id_level_id_idx" ON "personal_bests"("game_id", "level_id");

-- CreateIndex
CREATE UNIQUE INDEX "levels_game_id_order_key" ON "levels"("game_id", "order");

-- CreateIndex
CREATE UNIQUE INDEX "levels_game_id_revision_key" ON "levels"("game_id", "revision");

-- AddForeignKey
ALTER TABLE "personal_bests" ADD CONSTRAINT "personal_bests_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
