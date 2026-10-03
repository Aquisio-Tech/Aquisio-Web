#!/bin/sh

set -eu

umask 0007

WRITABLE_DIRS="/var/www/storage /var/www/bootstrap/cache"

for directory in $WRITABLE_DIRS; do
    mkdir -p "$directory"
    chown -R www-data:www-data "$directory"
    find "$directory" -type d -exec chmod 770 {} \;
    find "$directory" -type f -exec chmod 660 {} \;
done

exec "$@"
