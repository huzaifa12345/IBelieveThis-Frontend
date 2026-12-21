/** Site + category FAQs for AEO. Shipping/return answers read storePolicy. */
import { returnPolicySummary, shippingPolicySummary } from '../utils/storePolicy.js';

const BASE_SITE_FAQS = [
  {
    q: 'What is a motorcycle guardian bell?',
    a: 'A motorcycle guardian bell is a small brass or metal bell traditionally hung on a bike for good luck and road spirit. Riders often gift them as a token of protection. Browse our guardian bells collection and hang yours securely from the frame or lower fork area.',
  },
  {
    q: 'Where should I hang a guardian bell?',
    a: 'Most riders hang a guardian bell low on the frame or near the front axle so it can ring freely. Keep it clear of moving parts and hot exhaust. For step-by-step tips, see our guide on how to hang a guardian bell, then pick a bell that fits your bike style.',
  },
  {
    q: 'How do I choose the right size for boots, jackets, or gloves?',
    a: 'Use our Size Guide for boots, jackets, gloves, and hats, then compare the listed sizes on each product page. If you are between sizes, read the product description notes and contact us before ordering so we can help you pick a confident fit.',
  },
  {
    q: 'How does shipping work at IBelieveThis?',
    a: 'SHIPPING_ANSWER',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'RETURN_ANSWER',
  },
  {
    q: 'How do I care for leather jackets, boots, and riding gloves?',
    a: 'Wipe gear after rides, keep leather conditioned as recommended for the material, and store items dry and away from direct heat. Check each product description for material-specific notes. Questions about care? Reach us through the Contact page.',
  },
  {
    q: 'How can I contact IBelieveThis?',
    a: 'Use the Contact page to send a message with your name, email, optional order number, and question. You can also email the support address listed there. We typically reply within the response time shown on Contact during business hours.',
  },
];

/** Category slug (or name keyword) → FAQs */
export const CATEGORY_FAQS = {
  default: [
    {
      q: 'Are these products made for motorcycle riders?',
      a: 'Yes. IBelieveThis focuses on motorcycle lifestyle gear for US riders — from guardian bells to boots, jackets, gloves, hats, and patches. Read each product page for materials, fit, and sizing, and use Contact if you need help choosing.',
    },
    {
      q: 'How do I know which size to order?',
      a: 'Open the Size Guide for boots, jackets, gloves, and hats, then match the sizes listed on the product. If a product has size options, select one before checkout. Still unsure? Message us on the Contact page before you buy.',
    },
    {
      q: 'When will my order ship?',
      a: 'SHIPPING_ANSWER Tracking is emailed when available. See the Shipping Policy for carrier details.',
    },
    {
      q: 'Can I return an item from this category?',
      a: 'RETURN_ANSWER Start a request from the Contact page with your order number. Do not ship items back until you receive return instructions.',
    },
  ],
  'guardian-bells': [
    {
      q: 'What is a guardian bell used for?',
      a: 'Riders hang guardian bells on motorcycles as a traditional good-luck charm meant to ward off road mischief. Choose a design that matches your bike, then hang it where it can ring freely. See our guardian bell guides for more background.',
    },
    {
      q: 'How do I hang a guardian bell on my motorcycle?',
      a: 'Mount the bell low on the frame or near the front end with a secure cable or bolt so it cannot snag. Keep clear of wheels, chains, and heat. Our How to Hang a Guardian Bell guide walks through placement tips step by step.',
    },
    {
      q: 'Do guardian bells make noise while riding?',
      a: 'Yes — a light ring on bumps is normal and part of the tradition. If you prefer a quieter ride, hang the bell where it has a short swing path. Product pages note size and style so you can pick the look you want.',
    },
    {
      q: 'Can I gift a guardian bell?',
      a: 'Guardian bells are popular rider gifts. Order from this category, then follow the Shipping Policy for delivery timing. Include a note at checkout if available, or Contact us if you need help with a gift order.',
    },
  ],
  boots: [
    {
      q: 'How should motorcycle boots fit?',
      a: 'Boots should feel secure through the ankle and midfoot without painful pressure points. Use the Size Guide and the sizes listed on each product. If you are between sizes, Contact us with your usual shoe size before ordering.',
    },
    {
      q: 'Are these boots for riding or everyday wear?',
      a: 'Many biker boots work for riding and street wear. Check each product description for shaft height, materials, and intended use. Pair with our jackets and gloves for a complete kit, and review Shipping Policy for delivery details.',
    },
    {
      q: 'How do I break in new biker boots?',
      a: 'Wear them for short walks first, keep leather conditioned if applicable, and avoid soaking them. Follow any care notes on the product page. Questions about fit after delivery? See the Return & Exchange Policy or Contact us.',
    },
  ],
  jackets: [
    {
      q: 'How do I choose a motorcycle jacket size?',
      a: 'Measure chest and compare with the Size Guide and the product’s size list. Allow room for a hoodie or base layer if you ride layered. Unsure between two sizes? Message us on the Contact page with your measurements.',
    },
    {
      q: 'What materials are your jackets made from?',
      a: 'Materials vary by style — many are leather or rider-ready outerwear. Each product page lists materials and features. Read the description carefully, then check Shipping and Returns policies before you checkout.',
    },
    {
      q: 'Can jackets be returned if the fit is wrong?',
      a: 'Yes, if the item meets the conditions on our Return & Exchange Policy page. Contact us within the stated window with your order number and do not return the jacket until you receive instructions.',
    },
  ],
  gloves: [
    {
      q: 'How should riding gloves fit?',
      a: 'Gloves should fit snug across the palm with full finger coverage and no excess bunching at the knuckles. Use the Size Guide and the sizes on the product page. Contact us if you need help matching your hand size.',
    },
    {
      q: 'Are these gloves for cold weather or summer?',
      a: 'It depends on the model. Product titles and descriptions note insulation, materials, and intended season. Pick the pair that matches your climate, then review Shipping Policy for delivery timing.',
    },
  ],
  hats: [
    {
      q: 'How do I pick a cowboy or rider hat size?',
      a: 'Measure your head circumference and compare with the Size Guide and the sizes listed on the product. If a hat is one-size, the description will say so. Contact us with your measurement if you want a recommendation.',
    },
    {
      q: 'Will my hat ship safely?',
      a: 'We pack carefully for US delivery. Carrier and timing details are on the Shipping Policy page, and tracking is sent when available. Damaged-in-transit issues should be reported via Contact with photos of the package.',
    },
  ],
  patches: [
    {
      q: 'How do I attach a patch?',
      a: 'Follow the method listed on the product page (sew-on, iron-on, or adhesive). Test on a scrap area when heat is involved. For jacket or vest placement ideas, Contact us — we are happy to share simple tips.',
    },
    {
      q: 'Do patches ship with other gear?',
      a: 'Yes. Patches can ship with other items in your order. SHIPPING_ANSWER',
    },
  ],
};

function fillPolicyAnswers(faqs, settings) {
  const shipping = `${shippingPolicySummary(settings)} Orders ship within the United States. Carrier and tracking details are on the Shipping Policy page.`;
  const returns = `${returnPolicySummary(settings)} Start a request from the Contact page with your order number.`;
  return (faqs || []).map((item) => ({
    ...item,
    a: String(item.a || '')
      .replaceAll('SHIPPING_ANSWER', shipping)
      .replaceAll('RETURN_ANSWER', returns),
  }));
}

export function buildSiteFaqs(settings = {}) {
  return fillPolicyAnswers(BASE_SITE_FAQS, settings);
}

/** Default FAQs when settings have not loaded yet — uses storePolicy defaults. */
export const SITE_FAQS = buildSiteFaqs();

export function faqsForCategory(category, settings = {}) {
  return fillPolicyAnswers(faqsForCategoryBase(category), settings);
}

function faqsForCategoryBase(category) {
  const slug = String(category?.slug || category?.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const name = String(category?.name || '').toLowerCase();

  if (CATEGORY_FAQS[slug]) return CATEGORY_FAQS[slug];
  if (name.includes('bell')) return CATEGORY_FAQS['guardian-bells'];
  if (name.includes('boot')) return CATEGORY_FAQS.boots;
  if (name.includes('jacket')) return CATEGORY_FAQS.jackets;
  if (name.includes('glove')) return CATEGORY_FAQS.gloves;
  if (name.includes('hat') || name.includes('cowboy')) return CATEGORY_FAQS.hats;
  if (name.includes('patch')) return CATEGORY_FAQS.patches;
  return CATEGORY_FAQS.default;
}

export function toFaqPageSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (faqs || []).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
