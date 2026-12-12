-- A per-category "tax excluded" flag the user sets on an income or expense
-- category. The Tax Summary report leaves a flagged category out altogether:
-- its income is not taxable income and its spending is neither an expense nor
-- a deduction. A category counts as excluded when it, or an ancestor, carries
-- the flag (the same rule as tax_deductible).
--
-- Rollout: additive, with a default, so a pod of the previous release keeps
-- inserting categories without naming the column. Every existing category
-- starts unflagged, so the report is unchanged until the user says otherwise.
-- Idempotent: ADD COLUMN IF NOT EXISTS.

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS tax_excluded BOOLEAN NOT NULL DEFAULT false;
