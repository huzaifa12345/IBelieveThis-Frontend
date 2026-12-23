import { buildSiteFaqs } from './faqs.js';
import { GUIDES } from './guides.js';
import { categoryIntro } from './categoryIntros.js';
import { SIZE_GUIDE } from './sizeGuide.js';
import { returnPolicySummary, shippingPolicySummary } from '../utils/storePolicy.js';
import { ORG_DISAMBIGUATION } from '../utils/organizationSchema.js';

const SITE_DEFAULT = 'https://www.ibelievethis.us';

function categorySlug(cat) {
  if (cat?.slug) return cat.slug;
  return String(cat?.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildLlmsTxt({ site = SITE_DEFAULT, settings = {}, categories = [] } = {}) {
  const etsy = String(settings.social_etsy || 'https://www.etsy.com/shop/IBelieveThis').trim();
  const catLines = (categories || [])
    .map((c) => `- ${c.name}: ${site}/category/${categorySlug(c)}`)
    .join('\n');

  return `# IBelieveThis

> ${ORG_DISAMBIGUATION} Ships from the USA.

Site: ${site}
Etsy: ${etsy}
Full facts: ${site}/llms-full.txt

## Brand summary

${ORG_DISAMBIGUATION} We sell motorcycle guardian bells, biker boots, jackets, riding gloves, cowboy hats, and patches. Product pages include descriptions, photos, pricing, availability, and sizes when applicable. ${shippingPolicySummary(settings)} ${returnPolicySummary(settings)}

## Shop categories

- All products: ${site}/all-products
${catLines || `- Browse categories from the home page: ${site}/`}

## Key pages

- Home: ${site}/
- About: ${site}/about
- Contact: ${site}/contact
- FAQ: ${site}/faq
- Size Guide: ${site}/size-guide
- Guides: ${site}/guides
- Shipping Policy: ${site}/shipping-policy
- Return & Exchange Policy: ${site}/return-policy
- Privacy Policy: ${site}/privacy-policy
- Terms and Conditions: ${site}/terms-and-conditions
- llms-full.txt: ${site}/llms-full.txt

## Guides

- What Is a Motorcycle Guardian Bell?: ${site}/guides/what-is-a-motorcycle-guardian-bell
- How to Hang a Guardian Bell: ${site}/guides/how-to-hang-a-guardian-bell
- How to Choose Biker Boots: ${site}/guides/how-to-choose-biker-boots

## Optional

- Sitemap: ${site}/sitemap.xml
`;
}

export function buildLlmsFullTxt({ site = SITE_DEFAULT, settings = {}, categories = [] } = {}) {
  const faqs = buildSiteFaqs(settings);
  const faqBlock = faqs.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n');
  const guideBlock = GUIDES.map((g) => {
    const sections = (g.sections || [])
      .map((s) => `#### ${s.h2}\n\n${s.body}`)
      .join('\n\n');
    return `### ${g.title}\n\nURL: ${site}/guides/${g.slug}\n\n${g.quickAnswer || g.description}\n\n${sections}`;
  }).join('\n\n');
  const catBlock = (categories || [])
    .map((c) => `### ${c.name}\n\nURL: ${site}/category/${categorySlug(c)}\n\n${categoryIntro(c)}`)
    .join('\n\n');
  const sizeBlock = SIZE_GUIDE.sections.map((s) => `### ${s.h2}\n\n${s.body}`).join('\n\n');

  const shippingBody = String(settings.policy_shipping || '').trim();
  const termsBody = String(settings.policy_terms || '').trim();
  const privacyBody = String(settings.policy_privacy || '').trim();

  return `# IBelieveThis — full facts

> ${ORG_DISAMBIGUATION} Ships from the USA.

Site: ${site}
Short index: ${site}/llms.txt

## Shipping and returns

${shippingPolicySummary(settings)}

${returnPolicySummary(settings)}

Shipping Policy: ${site}/shipping-policy

Return & Exchange Policy: ${site}/return-policy

${shippingBody ? `### Shipping Policy (store settings)\n\n${shippingBody}\n` : ''}
## Terms and Conditions

Canonical URL: ${site}/terms-and-conditions

${termsBody || 'See the Terms and Conditions page.'}

## Privacy Policy

${privacyBody || 'See the Privacy Policy page.'}

## FAQ

${faqBlock}

## Guides

${guideBlock}

## Category intros

${catBlock || 'Category pages are listed from the home page.'}

## Size Guide

URL: ${site}/size-guide

${SIZE_GUIDE.description}

${sizeBlock}
`;
}
