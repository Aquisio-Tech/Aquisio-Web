FROM php:8.4.12-cli-bookworm AS vendor

COPY --from=mlocati/php-extension-installer:2.9.1 /usr/bin/install-php-extensions /usr/local/bin/

RUN install-php-extensions \
        pdo_mysql \
        mysqli \
        bcmath \
        gd \
        intl \
        zip \
        opcache \
        pcntl \
        exif

COPY --from=composer:2.8.12 /usr/bin/composer /usr/bin/composer

ENV COMPOSER_ALLOW_SUPERUSER=1

WORKDIR /app

COPY composer.json composer.lock ./

RUN composer install --no-dev --no-interaction --no-progress --no-scripts --optimize-autoloader

COPY . .

RUN composer dump-autoload --optimize --no-dev --no-scripts

FROM node:22.14.0-alpine AS frontend

WORKDIR /app

COPY package.json package-lock.json ./

COPY scopi/scopi/package.json scopi/scopi/package-lock.json ./scopi/scopi/

RUN npm ci --no-audit --no-fund

RUN cd scopi/scopi && npm ci --no-audit --no-fund

COPY . .

RUN npm run build

FROM php:8.4.12-fpm-bookworm

COPY --from=mlocati/php-extension-installer:2.9.1 /usr/bin/install-php-extensions /usr/local/bin/

RUN install-php-extensions \
        pdo_mysql \
        mysqli \
        bcmath \
        gd \
        intl \
        zip \
        opcache \
        pcntl \
        exif

COPY docker/php/uploads.ini /usr/local/etc/php/conf.d/uploads.ini
COPY docker/entrypoint.sh /usr/local/bin/docker-entrypoint
RUN chmod 755 /usr/local/bin/docker-entrypoint \
    && sed -ri 's/^user = .*/user = www-data/; s/^group = .*/group = www-data/' \
        /usr/local/etc/php-fpm.d/www.conf

COPY --from=composer:2.8.12 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www

COPY . .

COPY --from=vendor /app/vendor ./vendor

COPY --from=frontend /app/public/build ./public/build

RUN mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && find storage bootstrap/cache -type d -exec chmod 770 {} \; \
    && find storage bootstrap/cache -type f -exec chmod 660 {} \;


EXPOSE 9000

ENTRYPOINT ["docker-entrypoint"]
CMD ["php-fpm"]
