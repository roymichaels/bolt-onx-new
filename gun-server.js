// gun-server.js
const express = require('express');
const http = require('http');
const path = require('path');
const Gun = require('gun');
require('gun/axe'); // enable the AXE relay
// No more `services/bots/api` import!

const app = express();
const server = http.createServer(app);

// initialize GUN on this HTTP server
const gun = Gun({
  web: server,
  file: 'data.json',
  radisk: true,
  multicast: false,
});

// top-level nodes
const bots = gun.get('onx_bot_tokens');
const posts = gun.get('onx_posts');

app.use(express.json());

// Bot authentication endpoint
app.post('/bots/auth', (req, res) => {
  const { token } = req.body || {};
  if (!token) {
    return res.status(401).json({ success: false });
  }

  bots.get(token).once((data) => {
    if (!data || data.token !== token) {
      return res.status(401).json({ success: false });
    }
    res.json({
      success: true,
      name: data.name,
      permissions: data.permissions || [],
    });
  });
});

// Bot create-post endpoint
app.post('/bots/post', (req, res) => {
  const { token, content } = req.body || {};
  if (!token || !content) {
    return res.status(400).json({ success: false });
  }

  bots.get(token).once((bot) => {
    if (
      !bot ||
      !Array.isArray(bot.permissions) ||
      !bot.permissions.includes('post:create')
    ) {
      return res.status(401).json({ success: false });
    }

    // generate a unique ID
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);

    const record = {
      id,
      userId: `bot-${bot.name}`,
      username: bot.name,
      fullName: bot.name,
      content,
      createdAt: new Date().toISOString(),
    };

    posts.get(id).put(record);
    res.json({ success: true });
  });
});

// serve your web build
const webBuildPath = path.join(__dirname, 'web-build');
app.use(express.static(webBuildPath));

// all other routes → index.html (SPA fallback)
app.use((req, res) => {
  res.sendFile(path.join(webBuildPath, 'index.html'));
});

// start listening
const PORT = process.env.PORT || 8765;
server.listen(PORT, () => {
  console.log(`🚀 Gun + frontend running at http://localhost:${PORT}`);
});
