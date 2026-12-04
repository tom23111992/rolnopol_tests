export interface InvalidResponse {
  name: string;
  status: number;
  body: string;
  expectedError: string;
}

export const INVALID_RESPONSES: InvalidResponse[] = [
  {
    name: 'server error with a message',
    status: 500,
    body: JSON.stringify({ success: false, error: 'Alerts service unavailable' }),
    expectedError: 'Error: Alerts service unavailable',
  },
  {
    name: 'success status with an unsuccessful body',
    status: 200,
    body: JSON.stringify({ success: false, error: 'Region not supported' }),
    expectedError: 'Error: Region not supported',
  },
  {
    name: 'error without a message',
    status: 503,
    body: JSON.stringify({ success: false }),
    expectedError: 'Error: Failed to load alerts',
  },
  {
    name: 'HTML instead of JSON',
    status: 502,
    body: '<html><body>Bad Gateway</body></html>',
    expectedError: "Error: Unexpected token '<'",
  },
  {
    name: 'truncated JSON',
    status: 200,
    body: '{"success":true,"data":{"today":',
    expectedError: 'Error:',
  },
];
