import { Request, Response, NextFunction } from 'express';
import { TenantService } from './TenantService';

export function tenantDomainMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const host = (req.headers.host || '').split(':')[0];
  const tenant = TenantService.resolveByDomain(host);

  if (tenant) {
    req.headers['x-tenant-slug'] = tenant.slug;
    res.locals.tenant = tenant;
  }

  if (req.protocol === 'http' && host !== 'localhost') {
    const httpsUrl = `https://${req.headers.host}${req.originalUrl}`;
    res.redirect(301, httpsUrl);
    return;
  }

  next();
}
