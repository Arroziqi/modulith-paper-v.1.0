#!/bin/sh
set -e

echo "Waiting for PostgreSQL..."
until pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER"; do
  sleep 1
done
echo "PostgreSQL ready"

echo "Running migrations..."
npx prisma migrate deploy
echo "Migrations done"

exec "$@"