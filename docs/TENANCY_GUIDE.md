# Multi-Tenancy Guide

This project supports multiple tenants so that data for different customers can live side by side without interference. Tenancy is handled entirely in the application layer through the `TenantService` and by namespacing database keys.

## TenantService Overview

The `TenantService` lives in `services/tenant/TenantService.ts` and contains a list of configured tenants and helper methods to resolve the current tenant.

```typescript
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain: string;
}

const TENANTS: Tenant[] = [
  { id: 'default', name: 'Default Tenant', slug: 'default', domain: 'localhost' },
];

export class TenantService {
  private static currentTenantId = 'default';
  static getCurrentTenantId(): string {
    return this.currentTenantId;
  }
  static setCurrentTenantId(tenantId: string) {
    this.currentTenantId = tenantId;
  }
  static resolveByDomain(domain: string): Tenant | null {
    return TENANTS.find(t => t.domain === domain) || null;
  }
  static resolveBySlug(slug: string): Tenant | null {
    return TENANTS.find(t => t.slug === slug) || null;
  }
  static resolve(domainOrSlug: string): Tenant | null {
    return this.resolveByDomain(domainOrSlug) || this.resolveBySlug(domainOrSlug);
  }
  static dbKey(base: string, tenantId: string = TenantService.currentTenantId): string {
    return `onx_${tenantId}_${base}`;
  }
}
```

* `resolveByDomain` and `resolveBySlug` search the `TENANTS` array for a match.
* `resolve` tries both so the service works for domain based and slug based routes.
* `dbKey` prefixes GunDB nodes with `onx_<tenantId>_` ensuring each tenant has its own data tree.

The middleware `tenantMiddleware` uses the request host to set the current tenant ID for server-side operations.

## Prefixing Data with `dbKey`

All services that write to GunDB use `TenantService.dbKey()` when storing records. For example the `PostsService` saves posts under a tenant specific key:

```typescript
const postData = { id: postId, tenantId: TenantService.getCurrentTenantId(), ... };
// store
gun.get(TenantService.dbKey('posts')).get(postId).put(postData);
```

The resulting node name is `onx_<tenantId>_posts`, effectively isolating records for each tenant.

## Adding a New Tenant

1. Open `services/tenant/TenantService.ts`.
2. Add a new entry to the `TENANTS` array with an `id`, human friendly name, `slug`, and `domain`:

```typescript
const TENANTS: Tenant[] = [
  { id: 'default', name: 'Default Tenant', slug: 'default', domain: 'localhost' },
  { id: 'acme', name: 'Acme Corp', slug: 'acme', domain: 'acme.example.com' },
];
```

3. Redeploy or restart the server so middleware picks up the new tenant.
4. Use the tenant's slug or domain in URLs to resolve the tenant at runtime.

## Service Worker Caching Per Tenant

The service worker at `public/sw.js` supports caching assets individually for each tenant. When registering the worker, a query parameter `slug` is passed:

```typescript
const swPath = businessSlug ? `/sw.js?slug=${businessSlug}` : '/sw.js';
```

Inside the worker, this parameter is read to create a tenant-specific cache name:

```javascript
const params = new URL(self.location.href).searchParams;
const tenant = params.get('slug');
const TENANT_CACHE_NAME = tenant ? `tenant-${tenant}` : 'app-cache';
```

During fetch events image responses are cached in that tenant specific store:

```javascript
if (!tenant) return;
if (event.request.destination === 'image') {
  event.respondWith(
    caches.open(TENANT_CACHE_NAME).then((cache) =>
      cache.match(event.request).then((resp) => {
        if (resp) return resp;
        return fetch(event.request)
          .then((network) => {
            if (network.ok) cache.put(event.request, network.clone());
            return network;
          })
          .catch(() => cache.match(FALLBACK_LOGO));
      })
    )
  );
}
```

To enable per-tenant caching simply pass the tenant slug to `registerSW`:

```typescript
registerSW(currentUser.username, tenantSlug);
```

This will register `/sw.js?slug=<tenantSlug>` and the worker will keep separate caches under `tenant-<tenantSlug>`.

## Domain Routing Middleware

Custom domains can point directly to a business storefront. A Next.js `middleware.ts` file detects the request hostname and rewrites to the appropriate slug while enforcing HTTPS:

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { TenantService } from '@/services/tenant/TenantService';

export function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').split(':')[0];
  const tenant = TenantService.resolveByDomain(host);

  if (req.nextUrl.protocol === 'http:' && host !== 'localhost') {
    const url = req.nextUrl.clone();
    url.protocol = 'https:';
    return NextResponse.redirect(url);
  }

  if (tenant && !req.nextUrl.pathname.startsWith(`/${tenant.slug}`)) {
    const url = req.nextUrl.clone();
    url.pathname = `/${tenant.slug}${req.nextUrl.pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}
```

Visiting `acme.example.com` automatically serves the content under `/acme` and ensures secure HTTPS connections.

---

By resolving tenants through `TenantService` and prefixing database keys, the application cleanly separates data for different organizations. Configuring service worker caching per tenant ensures that cached images and assets do not leak across tenants.
