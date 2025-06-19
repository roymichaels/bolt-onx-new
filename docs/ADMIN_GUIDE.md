# UNDERGROUND Admin Guide

This guide describes how to manage user roles using the command line script found in `scripts/assignRole.ts`.

## Assigning Roles

1. Ensure `ts-node` is available. Install it with:
   ```bash
   pnpm add -D ts-node
   ```
   or use `npx ts-node` without installation.
2. Run the script with a username and the desired role:
   ```bash
   npx ts-node scripts/assignRole.ts <username> <role>
   ```

The script writes to the `onx_admin_roles` node in GunDB and sets:

- `role`: the role name you provide
- `status`: `active`
- `grantedAt`: the current timestamp
- `grantedBy`: `script`

Example:
```bash
npx ts-node scripts/assignRole.ts alice moderator
```

After execution, the role assignment propagates to peers in the Gun network.
