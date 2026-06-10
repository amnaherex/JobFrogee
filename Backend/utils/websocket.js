const WebSocket = require('ws');

let wss = null;
const clients = new Set();

const initWebSocket = (server) => {
  wss = new WebSocket.Server({ server });
  
  wss.on('connection', (ws) => {
    console.log('Client connected to WebSocket');
    clients.add(ws);
    
    ws.on('close', () => {
      clients.delete(ws);
      console.log('Client disconnected');
    });
  });
  
  return wss;
};

// Broadcast to all connected clients
const broadcast = (event, data) => {
  const message = JSON.stringify({ event, data });
  
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
};

module.exports = { initWebSocket, broadcast };