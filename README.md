# Ira Backend — 1 Million User Chat API

A production-ready backend for a conversational AI chatbot, designed to handle 1 million users with horizontal scaling and real load test evidence.

![Architecture](docs/architecture-diagram.svg)

---

## The Goal

**Prove** the backend handles **3,000 concurrent connections at ~300 RPS** — what 1M users actually requires in server terms.

Not just claim it. Demonstrate it with load tests.

---

## Architecture

```
                        ALL USERS (1M)
                              │
               ┌──────────────┴──────────────┐
               │         CLOUDFLARE         │
               │   DDoS Protection + SSL   │
               │   Edge Rate Limiting       │
               └──────────────┬──────────────┘
                              │
               ┌──────────────▼──────────────┐
               │      CLOUD RUN              │
               │   3+ Auto-scaling Servers  │
               │   Load Balanced             │
               └──────────────┬──────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         │                    │                    │
    ┌────▼────────┐    ┌─────▼──────┐    ┌─────▼────────┐
    │   CLOUD SQL  │    │  UPSTASH   │    │   RESPONSE   │
    │  PostgreSQL  │    │   Redis    │    │   SERVICE    │
    │              │    │            │    │              │
    │ Sessions     │    │ Rate Lim   │    │ Mock (now)  │
    │ Messages     │    │ Counters   │    │ Claude (later)
    │ Conversations│    │ Metrics    │    │              │
    └─────────────┘    └────────────┘    └──────────────┘
```

### 3 Layers

| Layer | Technology | What It Does |
|-------|------------|--------------|
| **Edge** | Cloudflare | DDoS protection, SSL, rate limiting |
| **Compute** | Cloud Run | 3+ auto-scaling Fastify servers |
| **Data** | PostgreSQL + Redis | Persistent storage, shared rate limits |

---

## How It Handles 1M Users

### The Real Math

| From | To | Conversion |
|------|----|-----------|
| 1,000,000 registered users | 40,000 DAU | 4% daily active |
| 40,000 DAU | 12,000 peak hour | 30% active at once |
| 12,000 peak hour | 3,000 concurrent | 25% online simultaneously |
| 3,000 concurrent | ~300 RPS | 10 messages per session |
| 3,000 concurrent | 3,000 SSE connections | One stream per user |

**Target: 3,000 concurrent connections at ~300 RPS**

### Horizontal Scaling

- **Stateless app servers**: Any server handles any request
- **Shared Redis**: All servers share rate limit counters
- **Cloud Run auto-scale**: 3 → 100 instances based on load
- **Connection pooling**: PostgreSQL handles concurrent queries

### Rate Limiting (No Login Required)

```
Request arrives
    ↓
Cloudflare: IP limit 120 req/min    → block or pass
    ↓
App server: IP limit 60 req/min     → block or pass (backup)
    ↓
App server: Session limit 30 msg/min → block or pass
    ↓
App server: Max 5,000 concurrent    → queue or block
    ↓
Process request
```

---

## Tech Stack

| Component | Technology | Why |
|-----------|------------|-----|
| **Runtime** | Node.js + TypeScript | Team expertise, async I/O |
| **Framework** | Fastify | 2-3x faster than Express |
| **Database** | PostgreSQL (Cloud SQL) | ACID compliance, proper indexing |
| **Cache/Rate Limits** | Redis (Upstash) | Required for multi-instance correctness |
| **Hosting** | GCP Cloud Run | Auto-scales, pay-per-use |
| **CDN/DDoS** | Cloudflare | Free tier, edge protection |
| **Load Testing** | k6 | Industry standard |

**Total Cost: $0-10/month** at MVP scale

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/chat` | Send message, receive SSE stream response |
| `GET` | `/api/conversations/:session_id` | Get conversation history |
| `GET` | `/api/health` | Health check (db, redis, uptime) |
| `GET` | `/api/stats` | Live metrics across all instances |

### Example: Chat

```bash
curl -N -X POST https://your-app.run.app/api/chat \
  -H "Content-Type: application/json" \
  -d '{"session_id":"550e8400-e29b-41d4-a716-446655440000","message":"hello"}'

# Response (SSE stream):
data: heyyy
data: !
data: kaisi
data: ho
data: ?
```

---

## Live Stats Dashboard

Every deployed instance exposes `/api/stats` — real-time metrics visible to anyone:

```json
{
  "traffic": {
    "rps_current": 487,
    "rps_peak": 2103,
    "active_sse_connections": 2847,
    "total_requests_served": 1284930
  },
  "latency": {
    "p50_ms": 12,
    "p95_ms": 89,
    "p99_ms": 210
  },
  "rate_limiting": {
    "blocked_by_ip_last_hour": 342,
    "blocked_by_session_last_hour": 28
  },
  "system": {
    "instances": 3,
    "db_pool_active": 12,
    "db_pool_total": 30
  }
}
```

---

## Load Tests (The Proof)

Run the test suite to prove 1M user capacity:

```bash
# All 9 tests
npm run test:all

# Individual tests
npm run test:baseline       # 1 user, 100 messages
npm run test:sustained       # 500 users, 10 min
npm run test:connections     # 3,000 concurrent SSE
npm run test:spike           # 0 → 2000 RPS in 30s
npm run test:endurance       # 200 users, 1 hour
npm run test:ratelimit       # Abuse prevention
npm run test:integrity       # Data correctness
npm run test:failover        # Kill instance, zero downtime
npm run test:autoscale       # Scale up mid-test
```

### Pass Criteria

| Metric | Pass Threshold |
|--------|---------------|
| p50 latency | < 50ms |
| p99 latency | < 500ms |
| Error rate (5xx) | < 0.1% |
| Concurrent SSE | 3,000 stable |
| Memory (1hr) | < 50MB growth |
| Failover | 0 errors |

---

## Quick Start (Local)

```bash
# 1. Clone and install
git clone https://github.com/yourusername/ira-backend.git
cd ira-backend
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with DATABASE_URL and REDIS_URL

# 3. Start services (Postgres + Redis)
docker-compose up -d

# 4. Run migrations
npm run migrate

# 5. Start development server
npm run dev

# 6. Test
curl http://localhost:3000/api/health
```

---

## Deploy to Production

### Option 1: GCP Cloud Run (Recommended)

```powershell
# One-command deploy (requires gcloud CLI)
gcloud run deploy ira-backend \
  --source . \
  --region=asia-south1 \
  --allow-unauthenticated \
  --min-instances=3 \
  --max-instances=100 \
  --set-env-vars="DATABASE_URL=..." \
  --set-env-vars="REDIS_URL=..."
```

### Option 2: GitHub Actions (Auto-deploy)

Push to main → auto-deploys to Cloud Run

See `.github/workflows/deploy.yml`

---

## Response Service (LLM Abstraction)

The response generator is pluggable — swap mock for Claude without changing any other code:

```typescript
// src/services/response.ts
async function* generateResponse(
  input: string,
  history: Message[]
): AsyncGenerator<string> {
  // Today: streams mock Hinglish responses
  // Tomorrow: streams Claude tokens
  // Interface never changes
}
```

---

## Database Schema

```sql
-- Sessions (anonymous users)
CREATE TABLE sessions (
  id UUID PRIMARY KEY,
  ip_address INET,
  message_count INTEGER DEFAULT 0,
  first_seen_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversations (threads)
CREATE TABLE conversations (
  id UUID PRIMARY KEY,
  session_id UUID REFERENCES sessions(id),
  title VARCHAR(200),
  message_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages (the hot table)
CREATE TABLE messages (
  id UUID PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id),
  role VARCHAR(10) CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Critical index for 100M+ rows
CREATE INDEX idx_messages_conversation_time
  ON messages (conversation_id, created_at ASC);
```

---

## Project Structure

```
ira-backend/
├── src/
│   ├── index.ts              # Server startup
│   ├── config/env.ts         # Environment validation
│   ├── db/
│   │   ├── client.ts         # PostgreSQL pool
│   │   └── migrations/        # Schema migrations
│   ├── redis/client.ts       # Upstash connection
│   ├── routes/
│   │   ├── chat.ts           # POST /api/chat (SSE)
│   │   ├── conversations.ts  # GET /api/conversations
│   │   ├── health.ts         # GET /api/health
│   │   └── stats.ts          # GET /api/stats
│   ├── services/
│   │   ├── response.ts       # Mock → LLM abstraction
│   │   ├── rateLimiter.ts    # Redis rate limiting
│   │   └── metrics.ts        # Shared counters
│   └── utils/stream.ts       # SSE helpers
├── load-tests/               # 9 k6 load tests
├── docs/                     # Architecture diagrams
├── scripts/                  # Deploy scripts
├── Dockerfile                # Container image
├── docker-compose.yml        # Local dev environment
├── package.json
└── tsconfig.json
```

---

## License

MIT

---

## Related Docs

- [Architecture Diagram](docs/ira-architecture.drawio)
- [Deployment Guide](docs/CLOUDFLARE_CLOUDRUN_DEPLOYMENT.md)
- [Railway Deployment](docs/RAILWAY_DEPLOYMENT.md)
- [What We're Building](docs/ira-what-we-are-building.md)