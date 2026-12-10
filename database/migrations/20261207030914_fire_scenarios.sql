-- FIRE (financial independence, retire early) projection scenarios
-- (docs/specs/fire-projection.md): the owner's saved assumptions. The
-- projection itself is recomputed on every read and never stored.
--
-- Expand only; idempotent: safe to run multiple times.

CREATE TABLE IF NOT EXISTS fire_scenarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    -- Every assumption, in the shape FireInputs (backend/src/fire/fire-types.ts).
    inputs JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_fire_scenarios_user_name
    ON fire_scenarios(user_id, LOWER(name));

DROP TRIGGER IF EXISTS update_fire_scenarios_updated_at ON fire_scenarios;
CREATE TRIGGER update_fire_scenarios_updated_at
  BEFORE UPDATE ON fire_scenarios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE fire_scenarios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS fire_scenarios_isolation ON fire_scenarios;
CREATE POLICY fire_scenarios_isolation ON fire_scenarios
    USING (user_id = (SELECT app_current_user_id()) OR (SELECT app_bypass_rls()))
    WITH CHECK (user_id = (SELECT app_current_user_id()) OR (SELECT app_bypass_rls()));
