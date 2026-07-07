const http = require('http');

const data = JSON.stringify({
  origin: { lat: 12.9352, lng: 77.6245 },
  destination: { lat: 12.9420, lng: 77.6280 },
  algorithm: 'astar'
});

const req = http.request('http://localhost:8000/api/routing/find?include_steps=true', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
}, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => console.log('STATUS:', res.statusCode, '\nBODY:', body));
});
req.write(data);
req.end();
