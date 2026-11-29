-- Databases next to the main one (claude-kit, Р-18): e2e tests and the shadow database of Prisma Migrate.
-- Runs once, when the volume of the postgres service is empty. Written once by claude-kit, owned by the project.
CREATE DATABASE app_e2e;
CREATE DATABASE app_shadow;
