/** Organization JSON-LD — shared by SPA home, About, and prerender. */

export const SITE_URL = 'https://www.ibelievethis.us';
export const SITE_NAME = 'IBelieveThis';
export const ORG_DISAMBIGUATION =
  'IBelieveThis is a US-based online store for biker boots, riding gloves, leather motorcycle jackets, guardian bells, cowboy hats, and embroidered patches.';

const ETSY_DEFAULT = 'https://www.etsy.com/shop/IBelieveThis';

function readSetting(settings, key) {
  if (!settings) return '';
  if (typeof settings.get === 'function') {
    const value = settings.get(key, '');
    return value == null ? '' : String(value).trim();
  }
  const value = settings[key];
  return value == null ? '' : String(value).trim();
}

function absoluteUrl(path = '/') {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}

/**
 * @param {Record<string, string>} settings
 */
export function buildOrganizationSchema(settings = {}) {
  const get = (k) => readSetting(settings, k);

  const sameAs = [
    get('social_etsy') || ETSY_DEFAULT,
    get('social_facebook'),
    get('social_instagram'),
    get('social_pinterest'),
  ].filter(Boolean);

  const email = get('contact_email');
  const phone = get('contact_phone');
  // Structured keys only — never parse contact_address free text.
  const street = get('address_street');
  const city = get('address_city');
  const region = get('address_region');
  const postal = get('address_postal_code');
  const country = get('address_country');
  const hasStructuredAddress = Boolean(city && region && country);

  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    alternateName: 'ibelievethis.us',
    url: SITE_URL,
    logo: `${SITE_URL}/IBelieveThis.png`,
    description: ORG_DISAMBIGUATION,
    sameAs,
    areaServed: { '@type': 'Country', name: 'United States' },
  };

  if (email || phone) {
    const contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: absoluteUrl('/contact'),
      areaServed: get('service_area') || 'United States',
      availableLanguage: 'English',
    };
    if (email) contactPoint.email = email;
    if (phone) contactPoint.telephone = phone;
    org.contactPoint = contactPoint;
  }

  if (hasStructuredAddress) {
    org.address = {
      '@type': 'PostalAddress',
      addressLocality: city,
      addressRegion: region,
      addressCountry: country,
      ...(street ? { streetAddress: street } : {}),
      ...(postal ? { postalCode: postal } : {}),
    };
  }

  return org;
}
