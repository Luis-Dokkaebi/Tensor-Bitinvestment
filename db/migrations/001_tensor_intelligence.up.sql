-- BitInvestment · Tensor Intelligence — schema v1 (PostgreSQL ≥ 14)
-- Mirrors the in-app domain model (src/core/**). Not applied by the web app:
-- the deployed demo keeps state in the browser. Apply with:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_tensor_intelligence.up.sql
-- Every table carries provenance or versioning so results stay traceable.

BEGIN;

CREATE TYPE data_status   AS ENUM ('REAL', 'ESTIMATED', 'DEMO');
CREATE TYPE cell_quality  AS ENUM ('ok', 'missing', 'outlier', 'duplicate_resolved', 'stale', 'not_applicable');
CREATE TYPE venue_kind    AS ENUM ('spot', 'derivatives');
CREATE TYPE signal_status AS ENUM ('experimental', 'validada', 'descartada');
CREATE TYPE approval_state   AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE approval_purpose AS ENUM ('paper_trading', 'activation');
CREATE TYPE actor_kind    AS ENUM ('human', 'agent');

-- ---------------------------------------------------------------- reference
CREATE TABLE assets (
  id          text PRIMARY KEY,                 -- canonical symbol, e.g. BTC
  name        text NOT NULL,
  aliases     text[] NOT NULL DEFAULT '{}',     -- XBT, BTC-USD …
  listed_at   timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE venues (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  kind        venue_kind NOT NULL,
  status      data_status NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE data_sources (
  id            text PRIMARY KEY,               -- e.g. coinbase-public-candles
  name          text NOT NULL,
  status        data_status NOT NULL,
  endpoint      text,                           -- documented endpoint, never a secret
  requirements  text[] NOT NULL DEFAULT '{}',   -- what is missing before it can run
  verified_at   timestamptz,                    -- last successful call
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE feature_definitions (
  id            text NOT NULL,
  version       integer NOT NULL DEFAULT 1,
  label         text NOT NULL,
  unit          text NOT NULL,
  formula       text NOT NULL,
  window_len    integer NOT NULL CHECK (window_len >= 1),
  inputs        text[] NOT NULL,
  transform     text NOT NULL CHECK (transform IN ('log', 'none')),
  availability  text NOT NULL CHECK (availability IN ('all', 'derivatives')),
  method        text NOT NULL CHECK (method IN ('raw', 'derived')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, version)
);

-- ------------------------------------------------------------- observations
-- One row per raw observation as received (before alignment). A missing value
-- is the absence of a row, never a zero.
CREATE TABLE market_observations (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  asset_id      text NOT NULL REFERENCES assets(id),
  venue_id      text NOT NULL REFERENCES venues(id),
  source_id     text NOT NULL REFERENCES data_sources(id),
  variable      text NOT NULL,
  observed_at   timestamptz NOT NULL,           -- UTC
  value         double precision NOT NULL CHECK (value = value AND value <> 'Infinity'::float8 AND value <> '-Infinity'::float8),
  unit          text NOT NULL,
  status        data_status NOT NULL,
  method        text NOT NULL,                  -- how it was obtained / computed
  quality       cell_quality NOT NULL DEFAULT 'ok',
  ingested_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (asset_id, venue_id, variable, observed_at, source_id, ingested_at)
);
CREATE INDEX market_obs_asset_time_idx    ON market_observations (asset_id, observed_at);
CREATE INDEX market_obs_variable_time_idx ON market_observations (variable, observed_at);
CREATE INDEX market_obs_source_idx        ON market_observations (source_id);
CREATE INDEX market_obs_time_brin         ON market_observations USING brin (observed_at);

-- ------------------------------------------------------------------ tensors
CREATE TABLE tensor_datasets (
  version        text PRIMARY KEY,              -- content hash (FNV-1a in the app)
  frequency      text NOT NULL CHECK (frequency IN ('1m', '1h', '1d')),
  start_at       timestamptz NOT NULL,
  end_at         timestamptz NOT NULL CHECK (end_at > start_at),
  exclude_outliers boolean NOT NULL,
  data_status    data_status NOT NULL,          -- worst status of any cell
  shape          integer[] NOT NULL,            -- [A, F, T, V]
  observed_cells bigint NOT NULL,
  missing_cells  bigint NOT NULL,
  not_applicable_cells bigint NOT NULL,
  quality_report jsonb NOT NULL,
  storage_uri    text,                          -- where the dense array lives (object storage)
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tensor_dimensions (
  dataset_version text NOT NULL REFERENCES tensor_datasets(version) ON DELETE CASCADE,
  mode            smallint NOT NULL CHECK (mode BETWEEN 0 AND 3), -- 0 asset, 1 feature, 2 time, 3 venue
  position        integer NOT NULL,
  label           text NOT NULL,
  PRIMARY KEY (dataset_version, mode, position)
);

-- -------------------------------------------------------------- experiments
CREATE TABLE model_versions (
  id            text PRIMARY KEY,
  method        text NOT NULL CHECK (method IN ('cp', 'tucker', 'cp-ridge-strategy')),
  code_version  text NOT NULL,                  -- git commit of the engine
  params        jsonb NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE experiments (
  id               text NOT NULL,
  run_at           timestamptz NOT NULL,
  dataset_version  text NOT NULL REFERENCES tensor_datasets(version),
  model_version_id text REFERENCES model_versions(id),
  method           text NOT NULL CHECK (method IN ('cp', 'tucker')),
  params           jsonb NOT NULL,              -- includes seed and sub-tensor selection
  shape            integer[] NOT NULL,
  rel_error        double precision NOT NULL,
  holdout_error    double precision NOT NULL,
  holdout_baseline_error double precision NOT NULL,
  baselines        jsonb NOT NULL,
  iterations       integer NOT NULL,
  converged        boolean NOT NULL,
  elapsed_ms       double precision NOT NULL,
  param_count      integer NOT NULL,
  stability_fms    double precision,
  result_hash      text NOT NULL,               -- a re-run must reproduce it
  conclusion       text NOT NULL,
  data_status      data_status NOT NULL,
  run_by           text NOT NULL,
  PRIMARY KEY (id, run_at)
);
CREATE INDEX experiments_dataset_idx ON experiments (dataset_version);

CREATE TABLE factor_results (
  experiment_id     text NOT NULL,
  experiment_run_at timestamptz NOT NULL,
  mode              smallint NOT NULL,
  component         smallint NOT NULL,
  lambda            double precision,           -- CP only
  loadings          double precision[] NOT NULL, -- one value per position of the mode
  PRIMARY KEY (experiment_id, experiment_run_at, mode, component),
  FOREIGN KEY (experiment_id, experiment_run_at) REFERENCES experiments(id, run_at) ON DELETE CASCADE
);

CREATE TABLE regime_estimates (
  dataset_version text NOT NULL REFERENCES tensor_datasets(version),
  config          jsonb NOT NULL,               -- temperature, smoothing, hysteresis, min history
  config_hash     text NOT NULL,
  estimated_at    timestamptz NOT NULL,         -- the period being estimated
  label           text,
  raw_label       text,
  probabilities   jsonb,                        -- {regime: p}; NULL while history is insufficient
  confidence      double precision,
  PRIMARY KEY (dataset_version, config_hash, estimated_at)
);

CREATE TABLE risk_reports (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dataset_version text NOT NULL REFERENCES tensor_datasets(version),
  as_of           timestamptz NOT NULL,
  config          jsonb NOT NULL,
  portfolio       jsonb NOT NULL,
  assets          jsonb NOT NULL,
  scenarios       jsonb NOT NULL,               -- each with kind historical | synthetic
  alerts          text[] NOT NULL,
  data_status     data_status NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX risk_reports_dataset_idx ON risk_reports (dataset_version, as_of);

CREATE TABLE backtests (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dataset_version text NOT NULL REFERENCES tensor_datasets(version),
  config          jsonb NOT NULL,
  split           jsonb NOT NULL,               -- train / validation / test boundaries
  chosen_rank     integer NOT NULL,
  test_metrics    jsonb NOT NULL,               -- tensor, momentum, buy & hold
  sensitivity     jsonb NOT NULL,
  folds           jsonb NOT NULL,
  regime_breakdown jsonb NOT NULL,
  data_status     data_status NOT NULL,
  run_by          text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- governance
CREATE TABLE signal_hypotheses (
  id              text PRIMARY KEY,
  backtest_id     bigint REFERENCES backtests(id),
  hypothesis      text NOT NULL,
  assets          text[] NOT NULL,
  variables       text[] NOT NULL,
  train_period    tstzrange NOT NULL,
  validation_period tstzrange NOT NULL,
  test_period     tstzrange NOT NULL,
  frequency       text NOT NULL,
  entry_rule      text NOT NULL,
  exit_rule       text NOT NULL,
  costs           text NOT NULL,
  metrics         jsonb NOT NULL,
  limitations     text[] NOT NULL,
  status          signal_status NOT NULL DEFAULT 'experimental',
  data_status     data_status NOT NULL,
  dataset_version text NOT NULL REFERENCES tensor_datasets(version),
  created_by      text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  -- a DEMO-evaluated signal can never be validated
  CONSTRAINT demo_never_validated CHECK (NOT (status = 'validada' AND data_status = 'DEMO'))
);

CREATE TABLE approvals (
  id              text PRIMARY KEY,
  signal_id       text NOT NULL REFERENCES signal_hypotheses(id),
  purpose         approval_purpose NOT NULL,
  requested_by    text NOT NULL,
  requested_at    timestamptz NOT NULL,
  state           approval_state NOT NULL DEFAULT 'pending',
  decided_by      text,
  decided_by_kind actor_kind,
  decided_at      timestamptz,
  reason          text,
  CONSTRAINT four_eyes CHECK (decided_by IS NULL OR decided_by <> requested_by),
  CONSTRAINT humans_decide CHECK (decided_by_kind IS NULL OR decided_by_kind = 'human'),
  CONSTRAINT decision_complete CHECK ((state = 'pending') = (decided_by IS NULL))
);
CREATE UNIQUE INDEX approvals_one_pending_idx ON approvals (signal_id, purpose) WHERE state = 'pending';

CREATE TABLE config_versions (
  version     integer PRIMARY KEY,
  config      jsonb NOT NULL,
  note        text NOT NULL,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Append-only, hash-chained audit log.
CREATE TABLE audit_events (
  seq         bigint PRIMARY KEY,
  at          timestamptz NOT NULL,
  actor_id    text NOT NULL,
  actor_role  text NOT NULL,
  actor_kind  actor_kind NOT NULL,
  action      text NOT NULL,
  target      text NOT NULL,
  details     jsonb NOT NULL,
  prev_hash   text NOT NULL,
  hash        text NOT NULL UNIQUE
);
CREATE INDEX audit_events_target_idx ON audit_events (target);

CREATE FUNCTION audit_events_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_events es de solo inserción';
END;
$$;
CREATE TRIGGER audit_events_no_update BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION audit_events_immutable();

COMMIT;
