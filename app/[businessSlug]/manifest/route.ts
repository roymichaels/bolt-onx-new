import { BusinessService } from '@/services/business/BusinessService';

export async function GET(
  req: Request,
  { params }: { params: { businessSlug: string } }
) {
  try {
    const business = await BusinessService.getBusiness(params.businessSlug);
    if (!business) {
      return new Response('Not Found', { status: 404 });
    }

    const logo = business.logo || '/assets/images/icon-192.png';
    const manifest = {
      name: business.name,
      short_name: business.name.slice(0, 12),
      start_url: `/${params.businessSlug}`,
      display: 'standalone',
      theme_color: '#000',
      background_color: '#121212',
      orientation: 'portrait',
      icons: [
        { src: logo, sizes: '192x192', type: 'image/png' },
        { src: logo, sizes: '512x512', type: 'image/png' },
      ],
    };

    return new Response(JSON.stringify(manifest), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response('Error generating manifest', { status: 500 });
  }
}

export default function ManifestRoute() {
  return null;
}
