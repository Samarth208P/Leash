-- Deployment bootstrap only. Application migrations remain apps/api/migrations/*.sql.
BEGIN;
CREATE SCHEMA IF NOT EXISTS leash AUTHORIZATION postgres;
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'leash_app') THEN
    CREATE ROLE leash_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
END
$$;
REVOKE ALL ON SCHEMA leash FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA leash TO leash_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA leash REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA leash REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
-- A schema-scoped default revoke cannot remove PostgreSQL's global PUBLIC function
-- EXECUTE default. harden.sql explicitly revokes function access after migration.
COMMIT;
