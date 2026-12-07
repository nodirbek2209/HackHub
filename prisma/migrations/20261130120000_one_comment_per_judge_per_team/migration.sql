-- One comment per judge per team (J3). The comments table has had no writer
-- until now, so no existing rows can conflict.
CREATE UNIQUE INDEX "comments_judge_id_team_id_key" ON "comments"("judge_id", "team_id");
