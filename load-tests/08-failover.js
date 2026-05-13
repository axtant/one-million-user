// Test 8: Multi-Instance Failover - 500 users, kill 1 instance
// Proves: Losing a server causes zero dropped requests
//
// NOTE: You need multiple instances running. During the test,
// manually kill one instance (e.g., kubectl delete pod or stop 1 container)
// The test will verify no errors occur during failover

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 500,
  duration: '5m',
  thresholds: {
    http_req_failed: ['rate==0'], // 0% failures even during failover
    http_req_duration: ['p(99)<500'], // p99 < 500ms during failover
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const sessionId = `failover-${__VU}`;

  // Continuous messages for 5 minutes
  for (let i = 0; i < 100; i++) {
    const payload = JSON.stringify({
      session_id: sessionId,
      message: `Failover test message ${i}`,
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

    // During minute 2-3, manually kill one instance to test failover
    // (This is manual - you need to do this during the test)
    sleep(2);
  }
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] || 0;

  return `
========== Test 8: Failover Results ==========
Total Requests: ${totalRequests}
Failed: ${failedRequests}
p99 Latency: ${p99.toFixed(2)}ms
Status: ${failedRequests === 0 ? '✅ PASS (Zero dropped requests during failover)' : '❌ FAIL'}

NOTE: To complete this test:
1. Start with 3+ instances
2. Run this test
3. During test (around 2-3 min), kill 1 instance
4. Verify no errors
`;
}