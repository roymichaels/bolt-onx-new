const { gun } = require('../services/gun');

async function clear() {
  console.log('Clearing Gun user data...');
  gun.get('onx_users').put(null);
  gun.get('onx_admin_roles').put(null);
  gun.get('onx_user_keys').put(null);
  gun.get('onx_auth').put(null);
  console.log('Database clear request sent. Data may persist on peers until they sync.');
  setTimeout(() => process.exit(), 2000);
}

clear();
