# Deployment

The API and admin panel run with Docker Compose on the AWS Lightsail server of the
[Hannaru](https://github.com/bek-engineer/Hannaru) demo. Hannaru's Caddy gets the certificate and passes the requests on.

```
visitor --> Vercel (React) --/api, /socket.io--> Caddy --> starbelly-api --> MongoDB Atlas
visitor ----------------------/admin-----------> Caddy --> starbelly-api
```

## First start

1. The DNS A record of `starbelly-api.duckdns.org` points to the server.
2. The server has a Hannaru version with `infra/production/sites/`, and it is running. It makes the network `hannaru-edge`.
3. On the server:

```bash
cd ~ && git clone https://github.com/bek-engineer/Starbelly-admin.git && cd Starbelly-admin
cp .env.production.example .env.production && chmod 600 .env.production
while grep -q '=replace-me' .env.production; do
  sed -i "0,/=replace-me/s//=$(openssl rand -hex 32)/" .env.production
done
nano .env.production              # set MONGO_URL
docker compose -f docker-compose.prod.yml up -d --build --wait
cp deploy/starbelly.caddy ~/Hannaru/infra/production/sites/
cd ~/Hannaru && docker compose -f docker-compose.prod.yml --env-file .env.production exec caddy caddy reload --config /etc/caddy/Caddyfile
```

4. `https://starbelly-api.duckdns.org/health` answers `{"status":"ok"}`. Only then the React site is switched to it
   (`vercel.json` in Starbelly-react-vite).

## New version

```bash
cd ~/Starbelly-admin && git pull && docker compose -f docker-compose.prod.yml up -d --build --wait
```

The API is away for a few seconds.

## Good to know

- If the start fails, the reason is usually the database: `docker compose -f docker-compose.prod.yml logs --tail 50`.
- The demo data is reset at 05:00 in Korea by the API itself (`DEMO_RESET`).
- An old copy on Render (`starbelly-api.onrender.com`) stays only for old links. Nothing keeps it awake: it
  sleeps, and the first visit takes 30-50 seconds. It uses the same database.
