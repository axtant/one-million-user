// Test 1: Baseline - 1 user, 100 sequential messages
// Proves: Basic end-to-end works

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1,
  duration: '2m',
  thresholds: {
    http_req_failed: ['rate==0'], // 0% failure
    http_req_duration: ['p(95)<500'], // p95 < 500ms
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const sessionId = 'baseline-test-' + __VU;

  // Send 100 sequential messages
  for (let i = 1; i <= 100; i++) {
    const payload = JSON.stringify({
      session_id: sessionId,
      message: `Test message ${i}`,
    });

    const params = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const res = http.post(`${BASE_URL}/api/chat`, payload, params);

    check(res, {
      'status is 200': (r) => r.status === 200,
      'has SSE response': (r) => r.headers['content-type']?.includes('text/event-stream'),
    });

    sleep(0.5); // Wait 500ms between messages
  }
}

export function handleSummary(data) {
  return {
    'stdout': textSummary(data),
  };
}

function textSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const p95 = data.metrics.http_req_duration?.values?.['p(95)'] || 0;

  return `
========== Test 1: Baseline Results ==========
Total Requests: ${totalRequests}
Failed: ${failedRequests}
p95 Latency: ${p95.toFixed(2)}ms
Status: ${failedRequests === 0 ? '✅ PASS' : '❌ FAIL'}
`;
}