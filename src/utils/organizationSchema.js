/** Organization JSON-LD — shared by SPA home, About, and prerender. */

export const SITE_URL = 'https://www.ibelievethis.us';
export const SITE_NAME = 'IBelieveThis';
export const ORG_DISAMBIGUATION =
  'IBelieveThis is a US-based online store for motorcycle gear and guardian bells.';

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
  const street = get('contact_street') || get('address_street');
  const city = get('contact_city') || get('address_city');
  const region = get('contact_region') || get('address_region');
  const postal = get('contact_postal_code') || get('address_postal_code');
  const country = get('contact_country') || get('address_country');
  const hasStructuredAddress = Boolean(street && city && country);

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
      streetAddress: street,
      addressLocality: city,
      addressCountry: country,
      ...(region ? { addressRegion: region } : {}),
      ...(postal ? { postalCode: postal } : {}),
    };
  }

  return org;
}
