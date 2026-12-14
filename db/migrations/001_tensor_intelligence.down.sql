-- Reverts 001_tensor_intelligence.up.sql. DESTRUCTIVE: drops all module tables and data.
BEGIN;

DROP TRIGGER IF EXISTS audit_events_no_update ON audit_events;
DROP FUNCTION IF EXISTS audit_events_immutable();

DROP TABLE IF EXISTS audit_events;
DROP TABLE IF EXISTS config_versions;
DROP TABLE IF EXISTS approvals;
DROP TABLE IF EXISTS signal_hypotheses;
DROP TABLE IF EXISTS backtests;
DROP TABLE IF EXISTS risk_reports;
DROP TABLE IF EXISTS regime_estimates;
DROP TABLE IF EXISTS factor_results;
DROP TABLE IF EXISTS experiments;
DROP TABLE IF EXISTS model_versions;
DROP TABLE IF EXISTS tensor_dimensions;
DROP TABLE IF EXISTS tensor_datasets;
DROP TABLE IF EXISTS market_observations;
DROP TABLE IF EXISTS feature_definitions;
DROP TABLE IF EXISTS data_sources;
DROP TABLE IF EXISTS venues;
DROP TABLE IF EXISTS assets;

DROP TYPE IF EXISTS actor_kind;
DROP TYPE IF EXISTS approval_purpose;
DROP TYPE IF EXISTS approval_state;
DROP TYPE IF EXISTS signal_status;
DROP TYPE IF EXISTS venue_kind;
DROP TYPE IF EXISTS cell_quality;
DROP TYPE IF EXISTS data_status;

COMMIT;
