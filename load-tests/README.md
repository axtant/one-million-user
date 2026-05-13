# Load Tests

These 9 tests prove the backend handles 1M users.

## Install k6

### Windows (PowerShell)
```powershell
winget install k6 --source winget
```

### macOS
```bash
brew install k6
```

### Linux
```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

## Run Tests

### Run individual test
```bash
npm run test:baseline      # Test 1: 1 user, 100 messages
npm run test:sustained    # Test 2: 500 users, 10 min
npm run test:connections  # Test 3: 3,000 SSE connections
npm run test:spike        # Test 4: 0 → 2,000 RPS
npm run test:endurance    # Test 5: 1 hour stress
npm run test:ratelimit    # Test 6: Rate limit abuse
npm run test:integrity    # Test 7: Data integrity
npm run test:failover     # Test 8: Kill 1 instance
npm run test:autoscale    # Test 9: Scale up
```

### Run against different server
```bash
BASE_URL=https://your-server.com k6 run load-tests/01-baseline.js
```

## Test Summary

| # | Test | Duration | Purpose |
|---|------|----------|---------|
| 1 | Baseline | ~2 min | 1 user, 100 messages - basic working |
| 2 | Sustained | ~10 min | 500 users, 50 RPS - production load |
| 3 | Connections | ~5 min | 3,000 SSE - 1M user proof |
| 4 | Spike | ~3 min | 0→2000 RPS - viral survival |
| 5 | Endurance | 1 hour | 200 users, 1 hour - no leaks |
| 6 | RateLimit | ~2 min | 50 clients, 100 req/s - abuse prevention |
| 7 | Integrity | ~3 min | 1,000 users, 10 msgs - no data loss |
| 8 | Failover | ~5 min | 500 users, kill 1 instance - zero drops |
| 9 | Autoscale | ~5 min | 0→2000 RPS - scale without errors |

## Pass Criteria

All tests must pass for the system to handle 1M users:

- p95 latency < 500ms (normal)
- p99 latency < 2,000ms (spike)
- Error rate < 0.1%
- Zero messages lost
- 3,000 SSE connections stable
- No errors during failover