-- =====================================================================
-- One-time local provisioning for the travel boutique API.
-- Run as a PostgreSQL superuser, e.g.:
--   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f db\provision.sql
--
-- The script is idempotent: re-running it resets the travel_app password
-- to the value below. Use the SAME password in DB_PASSWORD and
-- TEST_DB_PASSWORD (or edit this file and re-run it).
-- =====================================================================

DO
$$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'travel_app') THEN
        CREATE ROLE travel_app LOGIN;
    END IF;
END
$$;

-- Always apply the password so re-running after an edit takes effect.
ALTER ROLE travel_app WITH LOGIN PASSWORD 'change-me';

SELECT 'CREATE DATABASE travel_boutique OWNER travel_app'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'travel_boutique')\gexec

SELECT 'CREATE DATABASE travel_boutique_test OWNER travel_app'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'travel_boutique_test')\gexec
