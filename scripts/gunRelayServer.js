const express = require('express');
const Gun = require('gun');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(Gun.serve);

const server = app.listen(8765, () => {
  console.log('Gun relay server running on port 8765');
});

const gun = Gun({ web: server });
