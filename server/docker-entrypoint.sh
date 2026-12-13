#!/bin/sh
set -e

echo "🚀 Starting Droptimizer Server..."

# Generate Prisma Client only if not already pre-built in the image
if [ ! -d "/app/node_modules/.prisma/client" ]; then
  echo "📦 Generating Prisma Client..."
  npx prisma generate
else
  echo "📦 Prisma Client already generated in image, skipping."
fi

# Apply migrations with automatic baseline for existing databases
echo "🔄 Applying database migrations..."
# Sortie et code de retour capturés séparément : tester le code d'un pipe vers
# grep annonçait un succès sur toute erreur autre que P3005 (base injoignable,
# migration invalide), et le serveur démarrait sur une base non migrée.
migrate_status=0
migrate_output=$(npx prisma migrate deploy 2>&1) || migrate_status=$?
echo "$migrate_output"

if [ "$migrate_status" -eq 0 ]; then
  echo "✅ Migrations applied successfully"
else
  case "$migrate_output" in
    *P3005*)
      echo "⚠️  Existing database detected without migration history"
      echo "🔧 Baselining existing schema..."

      # Mark all existing migrations as applied (baseline)
      for migration in /app/prisma/migrations/*/; do
        migration_name=$(basename "$migration")
        if [ "$migration_name" != "migration_lock.toml" ]; then
          echo "  ✓ Marking $migration_name as applied"
          npx prisma migrate resolve --applied "$migration_name" 2>/dev/null || true
        fi
      done

      # Now apply any new migrations
      echo "🔄 Applying new migrations..."
      npx prisma migrate deploy
      echo "✅ Migrations applied successfully"
      ;;
    *)
      echo "❌ Database migration failed (exit code $migrate_status), server not started"
      exit 1
      ;;
  esac
fi

# Initialize data if requested
if [ "$INIT_DATA_ON_START" = "1" ] || [ "$INIT_DATA_ON_START" = "true" ]; then
  echo "🌱 Initializing database with seed data..."
  node ./dist/scripts/initData.js
else
  # Données de référence WoW Forever : embarquées dans l'image, rejouables (upsert),
  # sans appel réseau ni effet sur Retail. initData les charge déjà ci-dessus.
  # Un échec est signalé sans empêcher le serveur de démarrer.
  echo "🌲 Seeding WoW Forever reference data..."
  node ./dist/scripts/seed/seedForever.js ||
    echo "⚠️  WoW Forever reference data seed failed, continuing startup"
fi

echo "✅ Startup complete, launching application..."

# Execute the main command (passed as arguments to this script)
exec "$@"
