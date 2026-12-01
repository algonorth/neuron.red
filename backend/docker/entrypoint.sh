#!/bin/sh
set -e

# The storage volume starts empty on first deploy (and may predate newly
# added subdirectories) — Laravel won't create these itself.
mkdir -p storage/app/public storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs

# Cache config/routes/views/events against this container's runtime env.
# Per-container filesystem, so app/worker/scheduler each cache their own.
php artisan optimize

# Only the app service sets AUTO_MIGRATE (compose.prod.yaml) — the worker
# and scheduler must not race it with concurrent migrations.
if [ "$AUTO_MIGRATE" = "true" ]; then
    php artisan migrate --force
fi

exec "$@"
