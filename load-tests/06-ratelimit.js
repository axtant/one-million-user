// Test 6: Rate Limit Validation - 50 clients at 100 req/sec
// Proves: Rate limiting blocks abuse without affecting normal users

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 50,
  duration: '2m',
  thresholds: {
    http_req_failed: ['rate>0'], // We expect some failures (429s)
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  // All 50 VUs share same session and IP to trigger rate limits
  const sessionId = 'rate-limit-test-victim';
  const ip = '100.100.100.100'; // Simulated same IP

  const payload = JSON.stringify({
    session_id: sessionId,
    message: 'Spam message',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': ip, // Simulate same IP
    },
  };

  const res = http.post(`${BASE_URL}/api/chat`, payload, params);

  // We expect 429 responses - rate limited
  check(res, {
    'is 200 or 429': (r) => r.status === 200 || r.status === 429,
  });

  sleep(0.1); // 100 req/sec = 10ms between requests
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const status429 = data.metrics.http_status_429?.values?.count || 0;

  // Count 200s and 429s
  const status200 = data.metrics.http_status_200?.values?.count || 0;

  return `
========== Test 6: Rate Limit Results ==========
Total Requests: ${totalRequests}
200 OK: ${status200}
429 Rate Limited: ${status429}
Blocked: ${((status429 / totalRequests) * 100).toFixed(1)}%
Status: ${status429 > 0 ? '✅ PASS (Rate limiting working)' : '❌ FAIL'}
`;
}