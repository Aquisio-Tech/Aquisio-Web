# PHP 8.4 FPM — exigido pelas dependências instaladas (symfony/* v8 usa
# property hooks, sintaxe disponível apenas no PHP 8.4+).
FROM php:8.4-fpm

# Instalador de extensões PHP (mlocati/docker-php-extension-installer)
COPY --from=mlocati/php-extension-installer /usr/bin/install-php-extensions /usr/local/bin/

# Extensões exigidas pelo Laravel 13 + MySQL (equivalente ao container de referência)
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

# Overrides de PHP.ini (upload de XML de nota fiscal, etc.)
COPY docker/php/uploads.ini /usr/local/etc/php/conf.d/uploads.ini

# Composer 2 (disponível no container para deploys: `composer install`)
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www

# vendor/ NÃO é instalado no build: o código (incluindo vendor/) vem do bind mount.
# Para deploy real, rode: docker compose exec app composer install --no-dev --optimize-autoloader

EXPOSE 9000

# CMD padrão da imagem php-fpm
CMD ["php-fpm"]
