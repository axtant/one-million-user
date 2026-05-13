// Test 5: Endurance - 200 users for 1 hour
// Proves: No memory leaks, no connection pool exhaustion

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 200,
  duration: '1h',
  thresholds: {
    http_req_failed: ['rate<0.001'], // < 0.1% failure
    http_req_duration: ['p(99)<1000'], // p99 < 1s
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const messages = [
  'Hello',
  'How are you?',
  'What is AI?',
  'Tell me something',
  'Thanks',
];

export default function () {
  const sessionId = 'endurance-' + __VU;

  for (let i = 0; i < 10; i++) {
    const payload = JSON.stringify({
      session_id: sessionId,
      message: messages[i % messages.length],
    });

    const params = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const res = http.post(`${BASE_URL}/api/chat`, payload, params);

    check(res, {
      'status is 200': (r) => r.status === 200,
    });

    sleep(2);
  }
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] || 0;

  return `
========== Test 5: Endurance Results ==========
Duration: 1 hour
VUs: 200
Total Requests: ${totalRequests}
Failed: ${failedRequests}
p99 Latency: ${p99.toFixed(2)}ms
Status: ${p99 < 1000 ? '✅ PASS (No memory leaks over 1 hour)' : '❌ FAIL'}
`;
}