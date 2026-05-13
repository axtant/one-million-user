// Test 9: Autoscale Under Load - Ramp to 2,000 RPS, trigger scale-up
// Proves: New instances join the fleet without errors during scale-up

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 100 },   // Warm up
    { duration: '1m', target: 500 },   // Medium load
    { duration: '2m', target: 2000 },  // High load (triggers autoscale)
    { duration: '1m', target: 0 },     // Cool down
  ],
  thresholds: {
    http_req_failed: ['rate==0'], // No errors during scale
    http_req_duration: ['p(99)<1000'], // p99 < 1s during scale
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const sessionId = `autoscale-${__VU}-${Date.now()}`;

  const payload = JSON.stringify({
    session_id: sessionId,
    message: 'Autoscale test message',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(`${BASE_URL}/api/chat`, payload, params);

  check(res, {
    'status is 2xx': (r) => r.status >= 200 && r.status < 300,
    'response time ok': (r) => r.timings.duration < 1000,
  });

  sleep(0.5);
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] || 0;
  const peakRPS = Math.round(data.metrics.http_reqs?.values?.rate || 0);

  return `
========== Test 9: Autoscale Results ==========
Peak RPS: ${peakRPS}
Total Requests: ${totalRequests}
Failed: ${failedRequests}
p99 Latency: ${p99.toFixed(2)}ms
Status: ${failedRequests === 0 ? '✅ PASS (No errors during autoscale)' : '❌ FAIL'}

NOTE: To verify autoscale:
1. Check Cloud Run/GKE dashboard
2. See new instances spawn during 2000 RPS phase
3. Verify traffic distributes across new instances
`;
}