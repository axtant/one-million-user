// Test 2: Sustained Load - 500 users, ~50 RPS for 10 minutes
// Proves: Handles normal production traffic

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    sustained_load: {
      executor: 'constant-vus',
      vus: 500,
      duration: '10m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.001'], // < 0.1% failure
    http_req_duration: ['p(99)<500'], // p99 < 500ms
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const messages = [
  'Hi Ira, how are you?',
  'What can you help me with?',
  'Tell me a joke',
  'How is the weather today?',
  'What is Node.js?',
];

export default function () {
  const sessionId = 'sustained-' + __VU + '-' + __iter;
  const message = messages[Math.floor(Math.random() * messages.length)];

  const payload = JSON.stringify({
    session_id: sessionId,
    message: message,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(`${BASE_URL}/api/chat`, payload, params);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(10); // 1 message every 10 seconds per VU
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const p99 = data.metrics.http_req_duration?.values?.['p(99)'] || 0;
  const errorRate = (failedRequests / totalRequests * 100).toFixed(2);

  return `
========== Test 2: Sustained Load Results ==========
Total Requests: ${totalRequests}
Failed: ${failedRequests}
Error Rate: ${errorRate}%
p99 Latency: ${p99.toFixed(2)}ms
Status: ${errorRate < 0.1 && p99 < 500 ? '✅ PASS' : '❌ FAIL'}
`;
}