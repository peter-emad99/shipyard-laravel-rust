#!/bin/sh
set -e

# Every container shares storage/, so they all share one generated APP_KEY.
key_file=storage/app/.app_key
if [ -z "$APP_KEY" ]; then
    if [ ! -s "$key_file" ]; then
        laravel-rust key:generate --show > "$key_file"
    fi
    APP_KEY="$(cat "$key_file")"
    export APP_KEY
fi

if [ "$1" = "serve" ]; then
    shift
    first_boot=false
    [ -f storage/app/database.sqlite ] || first_boot=true

    laravel-rust migrate --force

    if [ "$first_boot" = true ] && [ "${SEED_DATABASE:-true}" = true ]; then
        laravel-rust db:seed --force
    fi

    exec laravel-rust "$@"
fi

exec laravel-rust "$@"
