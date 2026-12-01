# syntax=docker/dockerfile:1

# Production image only — dev uses Sail (compose.yaml). Two runnable targets,
# wired together by compose.prod.yaml:
#   app — php-fpm + the full application (also runs the worker and scheduler)
#   web — nginx serving public/ and proxying .php to the app container

FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --no-scripts --prefer-dist
COPY . .
RUN composer dump-autoload --optimize --classmap-authoritative --no-dev

FROM php:8.5-fpm-alpine AS app
RUN apk add --no-cache --virtual .build-deps $PHPIZE_DEPS postgresql-dev libjpeg-turbo-dev libpng-dev libwebp-dev \
    && apk add --no-cache libpq libjpeg-turbo libpng libwebp \
    # opcache is already bundled+enabled in the 8.5 images — only the
    # settings in docker/opcache.ini are ours. gd + exif power server-side
    # avatar re-encoding and EXIF stripping.
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install pdo_pgsql pcntl gd exif \
    && apk del .build-deps
COPY docker/opcache.ini /usr/local/etc/php/conf.d/zz-opcache.ini
WORKDIR /var/www/html
COPY --from=vendor --chown=www-data:www-data /app ./
# public/storage is baked as a relative symlink instead of `artisan
# storage:link` at runtime: the web target needs the identical link against
# the shared storage volume, and a build-time link can't race across the
# three services that share this stage.
RUN ln -sfn ../storage/app/public public/storage \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs \
    && chown -R www-data:www-data storage bootstrap/cache
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
USER www-data
EXPOSE 9000
ENTRYPOINT ["entrypoint.sh"]
CMD ["php-fpm"]

FROM nginx:alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=vendor /app/public /var/www/html/public
RUN ln -sfn ../storage/app/public /var/www/html/public/storage
