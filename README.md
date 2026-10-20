# AQUISIO

Sistema de compras e cotações (AQUISIO) — Laravel 13 + MySQL 8.0, ambiente 100% Docker.

## Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (com Compose v2)

> Não é necessário PHP/Composer na máquina — tudo roda em containers.

## Como subir

```bash
docker compose up -d --build
```

A aplicação fica disponível em **http://localhost:8090**.

## Portas

| Serviço    | Porta (host) | Descrição                                            |
|------------|--------------|------------------------------------------------------|
| nginx      | **8090**     | Aplicação web (http://localhost:8090)                |
| phpmyadmin | **8081**     | http://localhost:8081 (login com credenciais abaixo) |
| MySQL      | **3308**     | Acesso externo ao banco (DBeaver, MySQL Workbench…). A porta 3307 já é usada pelo container de referência `glpi-mysql` da máquina. |
| php-fpm    | —            | Porta 9000 apenas interna (rede do compose)          |

## Banco de dados

| Parâmetro | Valor         |
|-----------|---------------|
| Host      | `db` (interno) / `localhost:3308` (externo) |
| Database  | `aquisio_local` |
| Usuário   | `aquisio` / senha `aquisio_pass_local` |
| Root      | `root` / senha `root_pass_local` |

Os dados persistem no volume nomeado `aquisio_db_data`.

## Rodar as migrations

```bash
docker compose exec app php artisan migrate --force
```

## Nota sobre vendor/

O `vendor/` já existe no projeto e é disponibilizado ao container via **bind mount** (`.:/var/www`) — por isso o build **não** roda `composer install`.

Para **deploy real** (sem bind mount), rode dentro do container:

```bash
docker compose exec app composer install --no-dev --optimize-autoloader
```

## Nota sobre o schema de referência

O schema original de compras está no container MySQL de referência **`glpi-mysql`** (MySQL **8.0.41**, porta **3307**, `root`/`root`) — as migrations deste projeto reproduzem sua estrutura.

## Comandos úteis

```bash
# Corrigir permissões de storage/bootstrap/cache (se necessário)
docker compose exec app chown -R www-data:www-data storage bootstrap/cache

# Acessar o container da aplicação
docker compose exec app sh

# Ver logs
docker compose logs -f app nginx db
```
