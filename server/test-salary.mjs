const res = await fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Salary Test',
    email: 'salary-test-' + Date.now() + '@gmail.com',
    password: 'Liaqat2026!',
    role: 'Worker',
    salary: 50000,
    startDate: '15-Jul-2026',
    cnic: '35678-9087655-1',
    phone: '0321-1234567',
  })
});
const data = await res.json();
console.log('Status:', res.status);
console.log('Salary in response:', data.user?.salary);
console.log('Full user:', JSON.stringify(data.user, null, 2));
