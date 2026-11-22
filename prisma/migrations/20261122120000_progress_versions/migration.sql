-- CreateTable
CREATE TABLE "progresses" (
    "player_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,

    CONSTRAINT "progresses_pkey" PRIMARY KEY ("player_id","game_id")
);

-- AddForeignKey
ALTER TABLE "progresses" ADD CONSTRAINT "progresses_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: every progress already stored starts at version 1.
INSERT INTO "progresses" ("player_id", "game_id", "version")
SELECT DISTINCT "player_id", "game_id", 1 FROM "personal_bests";
