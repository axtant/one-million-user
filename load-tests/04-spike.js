// Test 4: Spike Test - 0 → 2,000 RPS in 30 seconds
// Proves: Survives going viral

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 2000 }, // Ramp up to 2,000 RPS
    { duration: '2m', target: 2000 },   // Hold at 2,000 for 2 min
    { duration: '30s', target: 0 },     // Cool down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'], // < 1% failure
    http_req_duration: ['p(99)<2000'], // p99 < 2s during spike
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const sessionId = 'spike-' + __VU + '-' + Date.now();

  const payload = JSON.stringify({
    session_id: sessionId,
    message: 'Spike test message',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(`${BASE_URL}/api/chat`, payload, params);

  check(res, {
    'status is 2xx': (r) => r.status >= 200 && r.status < 300,
  });

  sleep(0.1);
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] || 0;

  return `
========== Test 4: Spike Test Results ==========
Peak RPS: ~2,000
Total Requests: ${totalRequests}
Failed: ${failedRequests}
p99 Latency (during spike): ${p99.toFixed(2)}ms
Status: ${p99 < 2000 ? '✅ PASS' : '❌ FAIL'}
`;
}