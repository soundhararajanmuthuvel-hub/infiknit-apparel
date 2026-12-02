import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://infiknitapparel.in';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/shop',
          '/about',
          '/contact',
          '/catalogue/sample',
          '/catalogue/bulk',
          '/catalogue/',
          '/privacy',
          '/terms'
        ],
        disallow: [
          '/shop?*',
          '/admin/',
          '/dashboard/',
          '/orders/',
          '/invoices/',
          '/api/',
          '/custom-design/',
          '/storage/'
        ]
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`
  };
}
