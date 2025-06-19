const fs = require('fs');
const path = require('path');

const buildDir = path.join(__dirname, '..', 'web-build');

if (fs.existsSync(buildDir)) {
  fs.rmSync(buildDir, { recursive: true, force: true });
  console.log('Removed existing web-build directory');
} else {
  console.log('web-build directory does not exist, skipping clean');
}
