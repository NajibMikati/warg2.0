-- Finding everything the record holds about one action or decision.
CREATE INDEX record_events_by_subject ON record_events (workspace_id, mode, subject);
