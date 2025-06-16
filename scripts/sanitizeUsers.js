const { gun } = require('../services/gun');

async function sanitize() {
  console.log('Scanning users for plaintext passwords...');
  gun.get('onx_users').map().once((userData, username) => {
    if (userData && userData.password) {
      gun.get('onx_users').get(username).get('password').put(null);
      console.log('Removed password for', username);
    }
  });

  setTimeout(() => {
    console.log('Sanitization complete');
    process.exit();
  }, 2000);
}

sanitize();
