/**
 * Production-build checks for cart revalidation.
 * Serves dist, injects mocked API responses, and does not create a real Stripe charge.
 *
 * Usage: node scripts/cart-revalidate-check.mjs
 * Expects an existing dist/ from `npm run build`.
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const port = Number(process.env.PORT || 4180);

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

const mockBoot = `<script>
(() => {
  const mode = sessionStorage.getItem('cartCheckMode') || 'price';
  const retry = () => sessionStorage.getItem('cartCheckRetry') === '1';
  const product = () => ({
    id: 5,
    name: 'Polo Shirt',
    price: '2000.00',
    discount_price: mode === 'price' ? '1111.00' : '1600.00',
    stock_quantity: mode === 'stock0' ? 0 : 2,
    is_active: true,
    sizes: [
      { size: '2-3 years', quantity: mode === 'stock0' ? 0 : 1 },
      { size: '5-6 years', quantity: 1 }
    ],
    image_url: '',
    images: [],
    category_id: 18
  });

  const payloadFor = (url) => {
    if (url.includes('/products/5') || url.includes('/products/polo-shirt-5')) {
      if (mode === 'inactive') return { status: 404, body: { error: 'Product not found' } };
      if ((mode === 'fail' || mode === 'slow') && !retry()) return { status: 503, body: { error: 'down' }, delay: mode === 'slow' ? 6000 : 0 };
      return { status: 200, body: product() };
    }
    if (url.includes('/shipping')) {
      return { status: 200, body: { shipping: { standard_cost: 0, free_threshold: 0, tax_rate_percent: 8.3, tax_rate: 0.083, label: 'Standard' } } };
    }
    if (url.includes('/payments/create-intent')) {
      window.__cartCheckIntentCalls = (window.__cartCheckIntentCalls || 0) + 1;
      const amount = mode === 'pi-mismatch' ? 1999.99 : 1732.80;
      return { status: 200, body: { clientSecret: 'pi_test_secret_mock', paymentIntentId: 'pi_test_mock', amount, currency: 'usd' } };
    }
    if (url.includes('/payments/')) {
      window.__cartCheckPaymentCalls = (window.__cartCheckPaymentCalls || 0) + 1;
      return { status: 200, body: { ok: true } };
    }
    if (url.includes('localhost:3002') || url.includes('/api/')) {
      return { status: 200, body: {} };
    }
    return null;
  };

  const NativeXHR = window.XMLHttpRequest;
  window.XMLHttpRequest = function () {
    const native = new NativeXHR();
    let fake = null;
    let useFake = false;
    return new Proxy(native, {
      get(target, prop) {
        if (prop === 'open') {
          return (method, url, ...rest) => {
            const planned = payloadFor(String(url || ''));
            useFake = Boolean(planned);
            if (!useFake) return target.open(method, url, ...rest);
            fake = {
              readyState: 1,
              status: 0,
              statusText: '',
              responseText: '',
              response: '',
              timeout: 0,
              upload: {},
              onloadend: null,
              onerror: null,
              ontimeout: null,
              onabort: null,
              open() {},
              setRequestHeader() {},
              abort() {},
              getAllResponseHeaders() { return 'content-type: application/json\\r\\n'; },
              getResponseHeader(name) { return String(name).toLowerCase() === 'content-type' ? 'application/json' : null; },
              send() {
                const finish = () => {
                  this.readyState = 4;
                  this.status = planned.status;
                  this.statusText = planned.status === 200 ? 'OK' : 'Error';
                  this.responseText = JSON.stringify(planned.body);
                  this.response = this.responseText;
                  if (typeof this.onloadend === 'function') this.onloadend();
                };
                if (planned.delay) setTimeout(finish, planned.delay);
                else finish();
              }
            };
            return;
          };
        }
        if (prop === 'send') return (body) => (useFake ? fake.send(body) : target.send(body));
        if (prop === 'setRequestHeader') return (...args) => (useFake ? undefined : target.setRequestHeader(...args));
        if (prop === 'abort') return () => (useFake ? fake.abort() : target.abort());
        if (prop === 'getAllResponseHeaders') return () => (useFake ? fake.getAllResponseHeaders() : target.getAllResponseHeaders());
        if (prop === 'getResponseHeader') return (name) => (useFake ? fake.getResponseHeader(name) : target.getResponseHeader(name));
        if (useFake && fake && prop in fake) {
          const value = fake[prop];
          return typeof value === 'function' ? value.bind(fake) : value;
        }
        const value = target[prop];
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, prop, value) {
        if (useFake && fake) {
          fake[prop] = value;
          return true;
        }
        target[prop] = value;
        return true;
      }
    });
  };
  window.XMLHttpRequest.prototype = NativeXHR.prototype;
})();
</script>`;

function inject(html) {
  if (html.includes('cartCheckMode')) return html;
  return html.replace(
    '<script type="module"',
    `${mockBoot}\n    <script type="module"`
  );
}

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html missing. Run npm run build first.');
  process.exit(1);
}

http
  .createServer((req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const candidates = [path.join(dist, rel), path.join(dist, rel, 'index.html')];
    for (const file of candidates) {
      if (file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isFile()) {
        if (file.endsWith('.html')) {
          res.writeHead(200, { 'Content-Type': mime['.html'] });
          res.end(inject(fs.readFileSync(file, 'utf8')));
          return;
        }
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
        return;
      }
    }
    res.writeHead(200, { 'Content-Type': mime['.html'] });
    res.end(inject(fs.readFileSync(path.join(dist, 'index.html'), 'utf8')));
  })
  .listen(port, '127.0.0.1', () => {
    console.log(`cart revalidate check server http://127.0.0.1:${port}`);
  });
