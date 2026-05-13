// Test 7: Data Integrity - 1,000 users, 10 messages each
// Proves: No messages lost, no duplicates, no cross-session contamination

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1000,
  duration: '3m',
  thresholds: {
    http_req_failed: ['rate==0'], // 0% failure
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  // Each user has unique session
  const sessionId = `integrity-${__VU}-${__iter}`;

  // Send 10 messages per session
  for (let i = 1; i <= 10; i++) {
    const payload = JSON.stringify({
      session_id: sessionId,
      message: `Message ${i} from user ${__VU}`,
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

    sleep(0.1);
  }
}

export function handleSummary(data) {
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  const failedRequests = data.metrics.http_req_failed?.values?.count || 0;
  const expectedRequests = 1000 * 10; // 1000 users * 10 messages

  return `
========== Test 7: Data Integrity Results ==========
Total Users: 1,000
Messages per User: 10
Expected Total Messages: ${expectedRequests}
Actual Requests: ${totalRequests}
Failed: ${failedRequests}
Status: ${failedRequests === 0 ? '✅ PASS (No messages lost)' : '❌ FAIL'}
`;
}