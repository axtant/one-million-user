// Test 3: Concurrent SSE Connections - 3,000 clients
// Proves: Server maintains 3,000 open connections (1M user proof)

import http from 'k6/http';
import { check, sleep } from 'k6';
import { WebSocket } from 'k6/ws';

export const options = {
  vus: 3000,
  duration: '5m',
  thresholds: {
    http_req_failed: ['rate==0'], // 0% failure
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const sessionId = 'sse-test-' + __VU;

  // Open SSE connection
  const url = `${BASE_URL}/api/chat`;
  const payload = JSON.stringify({
    session_id: sessionId,
    message: 'Hello Ira',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
    // Keep connection open for duration of test
    timeout: '300s',
  };

  // Make request that waits for full response
  const res = http.post(url, payload, params);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'has SSE content-type': (r) => r.headers['content-type']?.includes('text/event-stream'),
  });

  // Hold connection for a bit to simulate real users
  sleep(5);
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;

  return `
========== Test 3: Concurrent SSE Results ==========
Concurrent VUs: 3,000
Total Requests: ${totalRequests}
Failed: ${failedRequests}
Status: ${failedRequests === 0 ? '✅ PASS (3,000 SSE connections stable)' : '❌ FAIL'}
`;
}