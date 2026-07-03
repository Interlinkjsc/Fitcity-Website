// Helper sinh JSON-LD schema (SEO local). Verify theo Google docs.
const SITE = 'https://fitcity.fit';

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: 'FitCity',
    url: SITE,
    description:
      'Hệ thống lớp vận động & chỉnh tư thế cho trẻ 6–16 tuổi tại Hà Nội và TP.HCM.',
    areaServed: ['Hà Nội', 'Thành phố Hồ Chí Minh'],
  };
}

// WebSite schema (S6/T6.1) — định danh site cho Google (hỗ trợ sitelinks).
export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    name: 'FitCity',
    url: SITE,
    inLanguage: 'vi-VN',
    publisher: { '@id': `${SITE}/#organization` },
  };
}

interface Branch {
  slug: string; name: string; city: string; district: string;
  address: string; phone: string; hours: string;
  geo: { lat: number | null; lng: number | null };
  images?: string[];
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
    // Giờ học khung chung (T2–T6 chiều · T7–CN cả ngày) — đồng bộ với branches.json
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '16:00', closes: '20:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday', 'Sunday'], opens: '08:00', closes: '18:00' },
    ],
    priceRange: '$$',
  };
  if (b.images && b.images[0]) node.image = `${SITE}${b.images[0]}`;
  if (b.geo.lat && b.geo.lng) {
    node.geo = { '@type': 'GeoCoordinates', latitude: b.geo.lat, longitude: b.geo.lng };
  }
  return node;
}

// Service schema cho trang chương trình (S5/T5.1) — dịch vụ lớp vận động trẻ em.
interface ProgramLike { slug: string; name: string; summary: string; ages: string }
export function programServiceSchema(p: ProgramLike) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE}/chuong-trinh/${p.slug}/#service`,
    serviceType: p.name,
    name: `${p.name} — lớp vận động trẻ em FitCity`,
    description: p.summary,
    provider: { '@id': `${SITE}/#organization` },
    areaServed: ['Hà Nội', 'Thành phố Hồ Chí Minh'],
    audience: { '@type': 'PeopleAudience', suggestedMinAge: 6, suggestedMaxAge: 16 },
    url: `${SITE}/chuong-trinh/${p.slug}/`,
  };
}

// FAQPage schema (S5/S6) — câu hỏi thường gặp, hiện rich result.
export function faqSchema(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  };
}

// Article schema (S7/T7.4) — bài cẩm nang blog, hỗ trợ rich result + E-E-A-T.
interface ArticleLike {
  slug: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  image?: string;
}
export function articleSchema(a: ArticleLike) {
  const node: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${SITE}/blog/${a.slug}/#article`,
    headline: a.title,
    description: a.description,
    inLanguage: 'vi-VN',
    datePublished: a.pubDate.toISOString(),
    dateModified: (a.updatedDate ?? a.pubDate).toISOString(),
    mainEntityOfPage: `${SITE}/blog/${a.slug}/`,
    author: { '@id': `${SITE}/#organization` },
    publisher: { '@id': `${SITE}/#organization` },
  };
  if (a.image) node.image = `${SITE}${a.image}`;
  return node;
}

// BreadcrumbList (T4.8) — trỏ phân cấp Trang chủ › … › trang hiện tại.
export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE}${it.path}`,
    })),
  };
}
