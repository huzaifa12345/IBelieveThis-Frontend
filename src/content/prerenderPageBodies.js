/**
 * Full visible page bodies for prerender — same facts as the SPA pages.
 * Return/shipping wording always comes from storePolicy + settings.
 */
import { SIZE_GUIDE } from './sizeGuide.js';
import { getReturnConfig, returnPolicySummary, shippingPolicySummary } from '../utils/storePolicy.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function contactBits(settings, site) {
  const email = String(settings.contact_email || '').trim();
  const phone = String(settings.contact_phone || '').trim();
  const address = String(settings.contact_address || '').trim();
  const parts = [];
  if (email) {
    parts.push(`Email: <a href="mailto:${esc(email)}">${esc(email)}</a>`);
  }
  if (phone) parts.push(`Phone: ${esc(phone)}`);
  if (address) parts.push(`Address: ${esc(address)}`);
  const support = parts.length
    ? `<div><h2>Support</h2><p>${parts.join('<br/>')}</p></div>`
    : '';
  return { email, phone, address, support, contactLink: `<a href="${site}/contact">Contact</a>` };
}

export function returnPolicyHtml(settings, site) {
  const returns = getReturnConfig(settings);
  const days = returns.days;
  const rule = returns.shippingRule;
  const { support, contactLink } = contactBits(settings, site);
  return `<h1>Return &amp; Exchange Policy</h1>
<p>At IBelieveThis, we want you to love your gear. If something is not right, we offer a <strong>${days}-day money-back guarantee</strong> and exchange options on eligible orders.</p>
<h2>${days}-Day Money-Back Guarantee</h2>
<p>You may request a refund within <strong>${days} days</strong> of delivery if the item is unused, undamaged, and in its original condition with tags and packaging intact.</p>
<ul>
<li>Request must be submitted within ${days} days of receiving your order</li>
<li>Item must not have been worn for riding, washed, or altered</li>
<li>All original tags, labels, and packaging should be included</li>
<li>Approved refunds are issued to the original payment method</li>
</ul>
<h2>Exchanges</h2>
<p>Need a different size or style? We offer exchanges within the same <strong>${days}-day window</strong>, subject to stock availability.</p>
<ul>
<li>Exchange for size or an available alternate item of equal value</li>
<li>If the new item costs more, you pay the difference</li>
<li>If it costs less, we refund the difference after inspection</li>
<li>Exchanges follow the same condition rules as returns</li>
</ul>
<h2>How to Start a Return or Exchange</h2>
<ol>
<li>Contact us within ${days} days of delivery with your order number and reason for return or exchange via our ${contactLink}.</li>
<li>Wait for approval and return instructions. Do not ship items back without confirmation.</li>
<li>Pack the item securely in its original packaging and ship it as directed.</li>
<li>Once we receive and inspect the item, we process your refund or ship the exchange.</li>
</ol>
<h2>Non-Returnable Items</h2>
<ul>
<li>Items returned after the ${days}-day window</li>
<li>Used, worn, damaged, or altered products</li>
<li>Items missing tags, accessories, or original packaging</li>
<li>Final-sale or clearance items marked as non-returnable</li>
</ul>
<h2>Return Shipping</h2>
<p>${esc(rule)}</p>
<p>${esc(returnPolicySummary(settings))}</p>
${support}
<p>Questions? Use our ${contactLink} page.</p>`;
}

export function shippingPolicyHtml(settings, site) {
  const body = String(settings.policy_shipping || '').trim();
  const summary = shippingPolicySummary(settings);
  const { support, contactLink } = contactBits(settings, site);
  const main = body
    ? `<pre class="policy-pre">${esc(body)}</pre>`
    : `<p>${esc(summary)} Orders ship from the USA. Processing windows, carriers, and tracking are described here when published in store settings. Rates appear at checkout.</p>`;
  return `<h1>Shipping Policy</h1>
${main}
<p>${esc(summary)}</p>
${support}
<p>Questions? ${contactLink}</p>`;
}

export function privacyPolicyHtml(settings, site) {
  const body = String(settings.policy_privacy || '').trim();
  const { support, contactLink } = contactBits(settings, site);
  const main = body
    ? `<pre class="policy-pre">${esc(body)}</pre>`
    : `<p>We do not sell personal data. Payments are processed by Stripe. Contact us for privacy requests.</p>`;
  return `<h1>Privacy Policy</h1>
${main}
${support}
<p>Questions? ${contactLink}</p>`;
}

export function termsPolicyHtml(settings, site) {
  const body = String(settings.policy_terms || '').trim();
  const { support, contactLink } = contactBits(settings, site);
  const main = body
    ? `<pre class="policy-pre">${esc(body)}</pre>`
    : `<p>By using this site you agree to these terms. Questions? ${contactLink}.</p>`;
  return `<h1>Terms and Conditions</h1>
${main}
${support}
<p>Questions? ${contactLink}</p>`;
}

export function aboutPageHtml(settings, site) {
  const etsy = String(settings.social_etsy || 'https://www.etsy.com/shop/IBelieveThis').trim();
  const etsyHistory = String(settings.etsy_selling_history || '').trim();
  const serviceArea = String(settings.service_area || 'United States').trim() || 'United States';
  const reply = String(settings.reply_time || '').trim();
  const email = String(settings.contact_email || '').trim();
  return `<h1>About IBelieveThis</h1>
<p>IBelieveThis is a motorcycle lifestyle shop built for riders who want gear that looks sharp on the road and holds up for the long haul. From leather jackets and riding gloves to biker boots and everyday rider essentials, we curate pieces that blend classic biker style with real-world durability.</p>
<p>IBelieveThis is a US-based online store for motorcycle gear and guardian bells. You can also find us on <a href="${esc(etsy)}">Etsy</a>.${etsyHistory ? ` ${esc(etsyHistory)}` : ''}</p>
<h2>Trust &amp; service</h2>
<ul>
<li><strong>Service area:</strong> ${esc(serviceArea)}</li>
${email ? `<li><strong>Email:</strong> <a href="mailto:${esc(email)}">${esc(email)}</a></li>` : ''}
${reply ? `<li><strong>Response time:</strong> ${esc(reply)}</li>` : ''}
<li><strong>Returns:</strong> ${esc(returnPolicySummary(settings))}</li>
</ul>
<p><a href="${site}/faq">FAQ</a> · <a href="${site}/guides">Guides</a> · <a href="${site}/shipping-policy">Shipping Policy</a> · <a href="${site}/return-policy">Returns</a></p>`;
}

export function contactPageHtml(settings, site) {
  const email = String(settings.contact_email || '').trim();
  const phone = String(settings.contact_phone || '').trim();
  const address = String(settings.contact_address || '').trim();
  const hours = String(settings.business_hours || '').trim();
  const reply = String(settings.reply_time || '').trim();
  const serviceArea = String(settings.service_area || 'United States').trim() || 'United States';
  const returns = getReturnConfig(settings);
  return `<h1>Contact IBelieveThis</h1>
<p>Questions about sizing, shipping, returns, or an order? Use the contact form on this page${email ? ` or email <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}. We serve customers in ${esc(serviceArea)}.${reply ? ` ${esc(reply)}` : ''}</p>
<ul>
${hours ? `<li><strong>Hours:</strong> ${esc(hours)}</li>` : ''}
${phone ? `<li><strong>Phone:</strong> ${esc(phone)}</li>` : ''}
${address ? `<li><strong>Address:</strong> ${esc(address)}</li>` : ''}
<li><strong>Returns:</strong> eligible within ${returns.days} days — see the <a href="${site}/return-policy">Return &amp; Exchange Policy</a></li>
</ul>
<p><a href="${site}/shipping-policy">Shipping Policy</a> · <a href="${site}/return-policy">Return Policy</a> · <a href="${site}/faq">FAQ</a></p>`;
}

function sizeTableHtml(table) {
  if (!table?.headers?.length || !table?.rows?.length) return '';
  const head = table.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('');
  const body = table.rows
    .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
    .join('');
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

export function sizeGuideHtml(site) {
  return `<h1>${esc(SIZE_GUIDE.title)}</h1>
<p>${esc(SIZE_GUIDE.description)}</p>
${SIZE_GUIDE.sections
  .map(
    (section) =>
      `<h2>${esc(section.h2)}</h2><p>${esc(section.body)}</p>${sizeTableHtml(section.table)}`
  )
  .join('\n')}
<p><a href="${site}/faq">FAQ</a> · <a href="${site}/contact">Contact</a></p>`;
}
