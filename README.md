# AQUISIO

Sistema de compras e cotações (AQUISIO) — Laravel 13 + MySQL 8.0, ambiente 100% Docker.

## Pré-requisitos

- [Docker](https://docs.docker.com/engine/install/) com **Docker Compose v2** (`docker compose`).
- Não é necessário PHP, Composer ou Node.js instalados no host — tudo é compilado e executado em containers.

---

## 1. Ambiente de Desenvolvimento Local (`docker-compose.yml`)

Usa banco MySQL local em container (`db`) e bind mount do código-fonte (`.:/var/www`).

### Como subir localmente

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --force
```

A aplicação fica disponível em **http://localhost:8090**.

### Portas locais

| Serviço    | Porta (host)       | Descrição                                    |
|------------|--------------------|----------------------------------------------|
| nginx      | **8090**           | Aplicação web (`http://localhost:8090`)      |
| phpmyadmin | **127.0.0.1:8081** | Disponível com `--profile tools`             |
| php-fpm    | —                  | Porta `9000` apenas na rede interna Docker   |
| db (MySQL) | —                  | Porta `3306` apenas na rede interna Docker   |

---

## 2. Deploy em Servidor / Produção (`docker-compose.prod.yml`)

O arquivo `docker-compose.prod.yml` é voltado para servidor de produção com:
- **Banco de dados MySQL externo** (não sobe o container `db` local).
- **Build multi-stage autocontido** (`vendor/` do Composer e `public/build/` do Vite já vêm prontos dentro das imagens `app` e `nginx`, sem precisar rodar `composer` ou `npm` no host).
- **HTTPS na porta `443`** (com Certificado de Origem do Cloudflare) + **HTTP na porta `8090`**.

### Passo 1 — Instalar o Certificado de Origem (Cloudflare SSL)

No painel do Cloudflare:
1. Em **SSL/TLS → Origin Server → Create Certificate**, gere o certificado e a chave privada.
2. Em **SSL/TLS → Overview**, selecione o modo **Full (strict)**.
3. Em **DNS → Records**, deixe o domínio (ex.: `aquisio.com.br`) com a **nuvem laranja (Proxied)** ativa.

No servidor Linux, salve os dois arquivos em `/etc/ssl/aquisio` (fora do repositório Git):

```bash
sudo mkdir -p /etc/ssl/aquisio

# Cole o Certificado de Origem (-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----)
sudo nano /etc/ssl/aquisio/origin.pem

# Cole a Chave Privada (-----BEGIN PRIVATE KEY----- ... -----END PRIVATE KEY-----)
sudo nano /etc/ssl/aquisio/origin.key

# Ajuste dono e permissões (necessário para o container nginx ler a chave com segurança)
sudo chown root:root /etc/ssl/aquisio/origin.pem /etc/ssl/aquisio/origin.key
sudo chmod 644 /etc/ssl/aquisio/origin.pem
sudo chmod 600 /etc/ssl/aquisio/origin.key
```

*(Caso queira usar outro diretório no servidor, defina `SSL_CERT_DIR=/seu/caminho` no `.env`.)*

### Passo 2 — Configurar o `.env` no servidor

Na pasta do projeto no servidor, crie/ajuste o `.env` apontando para o banco externo e domínio HTTPS:

```env
APP_NAME=AQUISIO
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:... # gere com: php artisan key:generate --show
APP_URL=https://aquisio.com.br

DB_CONNECTION=mysql
DB_HOST=192.168.251.14
DB_PORT=3306
DB_DATABASE=aquisio_local
DB_USERNAME=aquisio_master
# Use aspas simples se a senha tiver caracteres especiais (\, $, ", ^, etc.)
DB_PASSWORD='sua_senha_do_banco'

AQUISIO_ROOT_PASSWORD='senha_forte_minimo_12_caracteres'

SESSION_SECURE_COOKIE=true
SANCTUM_STATEFUL_DOMAINS=aquisio.com.br,www.aquisio.com.br,localhost:8090,127.0.0.1:8090
```

> Garanta que o arquivo `.env` tenha permissão de leitura para o container (`chmod 644 .env` dentro de uma pasta restrita do projeto, ou `sudo chgrp 33 .env && chmod 640 .env`).

### Passo 3 — Subir (ou substituir containers antigos)

Se havia containers antigos rodando com o `docker-compose.yml` padrão, derrube-os primeiro:

```bash
docker compose down --remove-orphans
```

Em seguida, faça o build e suba o ambiente de produção:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Verifique se `aquisio-app` e `aquisio-nginx` estão saudáveis (`Up` / `healthy`):

```bash
docker compose -f docker-compose.prod.yml ps
```

### Passo 4 — Migrations, Seed inicial e Cache

```bash
# Cria/atualiza as tabelas no banco externo
docker compose -f docker-compose.prod.yml exec app php artisan migrate --force

# (Apenas em banco novo/vazio) Cria dados base + superadmin root@aquisio.com
# Atenção: DatabaseSeeder também executa DemoDataSeeder ao final.
docker compose -f docker-compose.prod.yml exec app php artisan db:seed --force

# Limpa caches antigos e gera cache otimizado de produção como www-data
docker compose -f docker-compose.prod.yml exec -u www-data app php artisan optimize:clear
docker compose -f docker-compose.prod.yml exec -u www-data app php artisan optimize
```

---

## 3. Como atualizar em deploys futuros (Produção)

Sempre que subir código novo no Git ou alterar o `.env`:

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build --force-recreate
docker compose -f docker-compose.prod.yml exec app php artisan migrate --force
docker compose -f docker-compose.prod.yml exec -u www-data app php artisan optimize:clear
docker compose -f docker-compose.prod.yml exec -u www-data app php artisan optimize
```

---

## 4. Portas configuráveis em Produção

Por padrão, o `docker-compose.prod.yml` expõe:
- **`443`** → HTTPS (Cloudflare Full Strict)
- **`8090`** → HTTP (acesso interno/teste)

Você pode alterar essas portas no `.env` sem editar o arquivo YAML:

```env
APP_HTTP_PORT=8090
APP_HTTPS_PORT=443
SSL_CERT_DIR=/etc/ssl/aquisio
```

## Comandos úteis (Produção)

```bash
# Ver logs em tempo real
docker compose -f docker-compose.prod.yml logs -f app nginx

# Testar status das migrations / conexão com o banco
docker compose -f docker-compose.prod.yml exec app php artisan migrate:status

# Abrir shell no container da aplicação
docker compose -f docker-compose.prod.yml exec app sh

# Derrubar os containers de produção
docker compose -f docker-compose.prod.yml down
```
