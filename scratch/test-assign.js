const http = require('http');

async function test() {
  const loginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@university.edu', password: 'password123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.access_token;
  console.log('Got token');

  const deptRes = await fetch('http://localhost:3001/api/auth/departments', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const depts = await deptRes.json();
  console.log('Depts:', depts);
  const deptId = depts.length > 0 ? depts[0].id : null;

  const issuesRes = await fetch('http://localhost:3001/api/issues', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const issues = await issuesRes.json();
  console.log('Issues:', issues);
  const issueId = issues.length > 0 ? issues[0].id : null;

  if (!deptId || !issueId) return;

  const patchRes = await fetch('http://localhost:3001/api/issues/' + issueId, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({
      assignedDepartmentId: deptId,
      status: 'ASSIGNED'
    })
  });
  
  if (!patchRes.ok) {
    const err = await patchRes.json();
    console.log('ERROR:', err);
  } else {
    const data = await patchRes.json();
    console.log('SUCCESS:', data);
  }
}
test();
