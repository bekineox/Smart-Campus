import http from 'http';

const data = JSON.stringify({
  role: 'STAFF',
  isManager: false,
  departmentId: null
});

const req = http.request({
  hostname: 'localhost',
  port: 3001,
  path: '/api/users/115b8711-cc8f-4ec3-a40a-35ff9667eafb',
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data),
    // Need a valid token here. I will just test via prisma update to make sure scalar departmentId works
  }
}, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => console.log('Response:', res.statusCode, body));
});

req.on('error', e => console.error(e));
req.write(data);
req.end();
