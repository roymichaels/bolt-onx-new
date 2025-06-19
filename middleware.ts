import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { TenantService } from '@/services/tenant/TenantService';

export function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').split(':')[0];
  const tenant = TenantService.resolveByDomain(host);

  // Force HTTPS in production when using custom domains
  if (req.nextUrl.protocol === 'http:' && host !== 'localhost') {
    const url = req.nextUrl.clone();
    url.protocol = 'https:';
    return NextResponse.redirect(url);
  }

  if (tenant) {
    const slug = tenant.slug;
    if (!req.nextUrl.pathname.startsWith(`/${slug}`)) {
      const url = req.nextUrl.clone();
      url.pathname = `/${slug}${req.nextUrl.pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next|assets|favicon.ico).*)'],
};
