Pulse DB schema and users service

Setup

1. Install dependencies:

```bash
npm install
```

2. Run the schema against your Postgres instance (example uses local defaults from `docker-compose.yml`):

```bash
psql postgresql://admin:password123@localhost:5432/pulse -f db/schema.sql
```

3. Set `DATABASE_URL` environment variable if you want to override the default connection string used by `services/usersService.js`.

Quick usage examples (Node):

```js
const svc = require('./services/usersService');

await svc.createUser('alice@example.com', 's3cret', 'alice');
const alice = await svc.getUserByEmail('alice@example.com');
```
