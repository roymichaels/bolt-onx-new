import { gun } from '../services/gun';

const [,, username, role] = process.argv;

if (!username || !role) {
  console.error('Usage: ts-node scripts/assignRole.ts <username> <role>');
  process.exit(1);
}

function assignRole(user: string, newRole: string) {
  console.log(`Assigning role '${newRole}' to user '${user}'...`);
  gun.get('onx_admin_roles').get(user).put({
    role: newRole,
    status: 'active',
    grantedAt: new Date().toISOString(),
    grantedBy: 'script',
  });
  console.log('Role update sent to GunDB.');
  setTimeout(() => process.exit(), 2000);
}

assignRole(username, role);
