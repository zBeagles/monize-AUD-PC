-- When the account's transactions were last brought in from outside: the
-- commit of a file import (QIF, OFX or CSV) into the account, or a successful
-- bank-sync download for the bank account linked to it. The Accounts list
-- shows it as "Last Updated". NULL means never imported or downloaded; typing
-- a transaction in by hand does not move it.
ALTER TABLE accounts
    ADD COLUMN IF NOT EXISTS last_imported_at TIMESTAMPTZ;
