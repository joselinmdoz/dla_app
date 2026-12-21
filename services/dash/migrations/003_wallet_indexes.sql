CREATE INDEX reward_runs_owner ON reward_runs(owner,granted,run_id);
CREATE INDEX reward_boxes_pending ON reward_boxes(run_id,ordinal) WHERE opened IS NULL;
