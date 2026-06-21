# SecureID Bill Pay Demo BFF

Node BFF for the bill payment demo. Creates payment sessions via **secureidpgbackend**, calls **Securepay** for VTU vending after checkout success.

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

Runs on `http://localhost:3001`.

### Database seed (first-time pgbackend setup)

```bash
docker exec -i secureid-postgres psql -U postgres -d secureid_db < scripts/seed-pgbackend.sql
docker restart secureid-payment-gateway
```

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health + dependency status |
| POST | `/api/bill-orders` | Create order + payment session |
| GET | `/api/bill-orders/:orderId` | Order status |
| POST | `/api/bill-orders/:orderId/fulfill` | Verify payment + vend airtime |
