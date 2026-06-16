// Helper sinh JSON-LD schema (SEO local). Verify theo Google docs.
const SITE = 'https://fitcity.vn';

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: 'FitCity',
    url: SITE,
    description:
      'Hệ thống lớp vận động & chỉnh tư thế cho trẻ 5–16 tuổi tại Hà Nội và TP.HCM.',
    areaServed: ['Hà Nội', 'Thành phố Hồ Chí Minh'],
  };
}

interface Branch {
  slug: string; name: string; city: string; district: string;
  address: string; phone: string; hours: string;
  geo: { lat: number | null; lng: number | null };
}

export function branchSchema(b: Branch) {
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['SportsActivityLocation', 'HealthClub'],
    '@id': `${SITE}/chi-nhanh/${b.slug}/#localbusiness`,
    name: b.name,
    parentOrganization: { '@id': `${SITE}/#organization` },
    url: `${SITE}/chi-nhanh/${b.slug}/`,
    telephone: b.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: b.address,
      addressLocality: b.district,
      addressRegion: b.city,
      addressCountry: 'VN',
    },
    priceRange: '$$',
  };
  if (b.geo.lat && b.geo.lng) {
    node.geo = { '@type': 'GeoCoordinates', latitude: b.geo.lat, longitude: b.geo.lng };
  }
  return node;
}
