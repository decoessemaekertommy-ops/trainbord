-- The copied rows cannot come back: this only restores the empty schema.
create schema if not exists backup_20261211;
revoke all on schema backup_20261211 from public, anon, authenticated;
