// Simple test server
const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Medbooking Test</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .success { color: green; }
          .info { background: #f0f0f0; padding: 10px; border-radius: 5px; margin: 10px 0; }
        </style>
      </head>
      <body>
        <h1 class="success">✅ Test Server Working!</h1>
        <p>If you can see this, the server is running correctly.</p>
        <div class="info">
          <h3>Server Info:</h3>
          <p><strong>URL:</strong> ${req.url}</p>
          <p><strong>Method:</strong> ${req.method}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>Port:</strong> 3001</p>
        </div>
        <button onclick="testAPI()">Test API Connection</button>
        <div id="result"></div>
        
        <script>
          function testAPI() {
            fetch('http://localhost:5000/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: 'admin@healthmate.com', password: '123456' })
            })
            .then(response => response.json())
            .then(data => {
              document.getElementById('result').innerHTML = 
                '<div class="info"><h3>API Test Result:</h3><pre>' + JSON.stringify(data, null, 2) + '</pre></div>';
            })
            .catch(error => {
              document.getElementById('result').innerHTML = 
                '<div class="info" style="background: #ffebee;"><h3>API Test Error:</h3><p>' + error.message + '</p></div>';
            });
          }
        </script>
      </body>
      </html>
    `);
  } else if (req.url === '/test') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      message: 'Test API working!', 
      timestamp: new Date().toISOString(),
      url: req.url 
    }));
  } else {
    res.writeHead(404, { 'Content-Type': 'text/html' });
    res.end(`
      <h1>404 - Not Found</h1>
      <p>Requested URL: ${req.url}</p>
      <p><a href="/">Go to Home</a></p>
    `);
  }
});

const PORT = 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Test server running on http://localhost:${PORT}`);
  console.log(`🌐 Also available on http://127.0.0.1:${PORT}`);
  console.log(`📱 Network access: http://[your-ip]:${PORT}`);
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
});




