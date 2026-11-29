# API servie par PHP-FPM. Les dépendances PHP (dossier vendor) viennent du projet :
# lancer d'abord composer install ou scripts/install.ps1.
FROM php:8.4-fpm

RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq-dev \
    && docker-php-ext-install pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

# OPcache évite de recompiler le code PHP à chaque requête
RUN php -m | grep -qi opcache || docker-php-ext-install opcache

COPY docker/php/datashare.ini /usr/local/etc/php/conf.d/datashare.ini
COPY docker/php/pool.conf /usr/local/etc/php-fpm.d/zz-datashare.conf

WORKDIR /var/www
COPY . .
RUN rm -f bootstrap/cache/*.php \
    && php artisan package:discover \
    && mkdir -p storage/app/uploads \
    && chown -R www-data:www-data storage bootstrap/cache
