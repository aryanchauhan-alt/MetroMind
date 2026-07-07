const http = require('http');

const data = JSON.stringify({
  origin: { lat: 0.8, lng: 0.2 },
  destination: { lat: 0.5, lng: 0.8 },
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
  res.on('end', () => console.log('STATUS:', res.statusCode, '\nBODY:', body.substring(0, 500)));
});
req.write(data);
req.end();
