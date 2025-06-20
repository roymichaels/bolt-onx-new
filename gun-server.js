// gun-server.js
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import Gun from 'gun';
import { createBotsRouter } from './services/bots/api';

// Needed to resolve __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Setup Express
const app = express();
const server = http.createServer(app);

// Bots REST API
app.use('/bots', createBotsRouter());

// Start GUN
Gun({
  web: server,
  file: 'data.json',
  radisk: true,
  multicast: false, // disable UDP multicast errors in some environments
});

// Serve static frontend from "web-build" (Expo web export)
const webBuildPath = path.join(__dirname, 'web-build');
app.use(express.static(webBuildPath));

// Fallback to index.html for SPA. Express 5 does not support the old
// `app.get('*')` syntax, so we use a catch-all middleware instead.
app.use((req, res) => {
  res.sendFile(path.join(webBuildPath, 'index.html'));
});

// Start the server
const PORT = process.env.PORT || 8765;
server.listen(PORT, () => {
  console.log(`🚀 Gun + frontend running at http://localhost:${PORT}`);
});
