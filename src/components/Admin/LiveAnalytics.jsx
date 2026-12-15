import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarRange,
  Eye,
  Globe2,
  RefreshCw,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { themeApi } from '../../services/themeApi';
import '../../assets/css/admin-live-analytics.css';

const POLL_MS = 8000;

const RANGE_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'custom', label: 'Custom' },
];

function formatCountry(code) {
  if (!code || code === 'Unknown') return 'Unknown';
  if (code === 'LOCAL') return 'Local (dev)';
  return code;
}

function eventMeta(type) {
  if (type === 'add_to_cart') return { label: 'Cart', className: 'cart' };
  if (type === 'begin_checkout') return { label: 'Checkout', className: 'checkout' };
  if (type === 'purchase') return { label: 'Purchase', className: 'purchase' };
  return { label: 'Page', className: 'page' };
}

function toInputDate(d) {
  const x = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  const yyyy = x.getFullYear();
  const mm = String(x.getMonth() + 1).padStart(2, '0');
  const dd = String(x.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function productKeyFromEvent(ev) {
  if (ev?.product_id) return String(ev.product_id);
  const path = String(ev?.path || '');
  const m = path.match(/^\/product\/([^/?#]+)/i);
  if (m?.[1]) return decodeURIComponent(m[1]);
  // Fallback: cart title "Product Name ×1"
  if (ev?.event_type === 'add_to_cart' && ev?.title) {
    return null; // resolved via search in openProductModal
  }
  return null;
}

function productImage(product) {
  if (!product) return '/placeholder.png';
  return product.image_url || product.images?.[0] || product.thumbnail || '/placeholder.png';
}

function money(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `$${n.toFixed(2)}`;
}

const LiveAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [range, setRange] = useState('today');
  const [customFrom, setCustomFrom] = useState(() => toInputDate(new Date()));
  const [customTo, setCustomTo] = useState(() => toInputDate(new Date()));
  const [modalOpen, setModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalProduct, setModalProduct] = useState(null);

  const queryParams = useMemo(() => {
    if (range === 'custom') {
      return { range: 'custom', from: customFrom, to: customTo };
    }
    return { range };
  }, [range, customFrom, customTo]);

  const load = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setError('');
        const res = await themeApi.getAnalyticsSummary(queryParams);
        setData(res);
        setUpdatedAt(new Date());
      } catch (e) {
        setError(e?.response?.data?.error || e.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    },
    [queryParams]
  );

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const closeProductModal = useCallback(() => {
    setModalOpen(false);
    setModalProduct(null);
    setModalError('');
    setModalLoading(false);
  }, []);

  const openProductModal = useCallback(async (ev) => {
    const key = productKeyFromEvent(ev);
    setModalOpen(true);
    setModalProduct(null);
    setModalError('');
    setModalLoading(true);
    try {
      let product = null;
      if (key) {
        product = await themeApi.getProductById(key);
      }
      if (!product && ev?.event_type === 'add_to_cart' && ev?.title) {
        const name = String(ev.title).replace(/\s*×\s*\d+\s*$/, '').trim();
        if (name) {
          const search = await themeApi.searchProducts(name);
          const list = Array.isArray(search) ? search : search?.products || [];
          product =
            list.find((p) => String(p.name || '').toLowerCase() === name.toLowerCase()) ||
            list[0] ||
            null;
        }
      }
      if (!product) throw new Error('Product not found');
      setModalProduct(product);
    } catch (e) {
      setModalError(e?.response?.data?.error || e.message || 'Could not load product');
    } finally {
      setModalLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeProductModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, closeProductModal]);

  const live = data?.live || {};
  const period = data?.period || data?.today || {};
  const rangeLabel = data?.range?.label || RANGE_OPTIONS.find((r) => r.key === range)?.label || 'Today';

  const maxCountryViews = Math.max(1, ...(data?.by_country || []).map((r) => r.views || 0));
  const maxPageViews = Math.max(1, ...(data?.top_pages || []).map((r) => r.views || 0));
  const maxCartAdds = Math.max(1, ...(data?.top_cart_products || []).map((r) => r.adds || 0));

  return (
    <div className="la-wrap">
      <div className="la-hero">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <h4 className="la-hero-title">
              <span className="la-live-dot" aria-hidden />
              <Activity size={22} /> Store analytics
            </h4>
            <p className="la-hero-sub">
              Real visitors only · bots filtered · live refresh every {POLL_MS / 1000}s
              {updatedAt ? ` · ${updatedAt.toLocaleTimeString()}` : ''}
            </p>
          </div>
          <button
            type="button"
            className="la-btn-ghost"
            onClick={() => load()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spinner-border spinner-border-sm border-0' : ''} />
            Refresh
          </button>
        </div>

        <div className="la-filters">
          <div className="la-seg" role="tablist" aria-label="Date range">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={range === opt.key}
                className={range === opt.key ? 'active' : ''}
                onClick={() => setRange(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {range === 'custom' ? (
            <div className="la-date-inputs">
              <CalendarRange size={14} opacity={0.75} />
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
              <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.75rem' }}>to</span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                max={toInputDate(new Date())}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          ) : null}
        </div>
      </div>

      {error ? <div className="la-alert">{error}</div> : null}

      <div className="la-live-strip">
        <div className="la-card la-card-live">
          <div className="la-label">
            <Users size={13} /> Active now
          </div>
          <div className="la-value ok">{live.active_visitors_5m ?? '—'}</div>
          <div className="la-hint">Unique sessions · last 5 min</div>
        </div>
        <div className="la-card la-card-live">
          <div className="la-label">
            <Eye size={13} /> Views · 5m
          </div>
          <div className="la-value">{live.page_views_5m ?? '—'}</div>
          <div className="la-hint">Realtime page views</div>
        </div>
        <div className="la-card la-card-live">
          <div className="la-label">
            <Eye size={13} /> Views · 15m
          </div>
          <div className="la-value">{live.page_views_15m ?? '—'}</div>
          <div className="la-hint">Short window traffic</div>
        </div>
      </div>

      <div className="la-kpi-grid">
        <div className="la-card la-card-kpi">
          <div className="la-label">Visitors · {rangeLabel}</div>
          <div className="la-value accent">{period.visitors ?? '—'}</div>
          <div className="la-hint">{period.page_views ?? 0} page views</div>
        </div>
        <div className="la-card la-card-kpi">
          <div className="la-label">
            <ShoppingCart size={13} /> Add to cart
          </div>
          <div className="la-value">{period.add_to_cart ?? '—'}</div>
          <div className="la-hint">{period.cart_sessions ?? 0} sessions with cart</div>
        </div>
        <div className="la-card la-card-kpi">
          <div className="la-label">Checkout / purchase</div>
          <div className="la-value ok">
            {period.begin_checkout ?? 0}
            <span style={{ fontSize: '1rem', color: '#94a3b8', fontWeight: 600 }}> / </span>
            {period.purchases ?? 0}
          </div>
          <div className="la-hint">Started checkout · completed</div>
        </div>
        <div className="la-card la-card-kpi">
          <div className="la-label">Abandoned carts</div>
          <div className="la-value warn">{period.abandoned_carts ?? '—'}</div>
          <div className="la-hint">Cart add, no purchase</div>
        </div>
      </div>

      <div className="la-panels">
        <div className="la-card">
          <div className="la-panel-head">
            <h6>
              <Globe2 size={16} color="#ea580c" /> Countries
            </h6>
            <span className="la-hint" style={{ margin: 0 }}>{rangeLabel}</span>
          </div>
          <div className="la-panel-body">
            {!data?.by_country?.length ? (
              <div className="la-empty">No visits in this range.</div>
            ) : (
              <table className="la-table">
                <thead>
                  <tr>
                    <th>Country</th>
                    <th className="num">Visitors</th>
                    <th className="num">Views</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_country.map((row, i) => (
                    <tr key={row.country}>
                      <td>
                        <span className="la-rank">{i + 1}</span>
                        {formatCountry(row.country)}
                        <div className="la-bar-wrap">
                          <div
                            className="la-bar"
                            style={{ width: `${Math.round((row.views / maxCountryViews) * 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="num">{row.visitors}</td>
                      <td className="num">{row.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="la-card">
          <div className="la-panel-head">
            <h6>
              <ShoppingCart size={16} color="#ea580c" /> Top cart adds
            </h6>
            <span className="la-hint" style={{ margin: 0 }}>{rangeLabel}</span>
          </div>
          <div className="la-panel-body">
            {!data?.top_cart_products?.length ? (
              <div className="la-empty">No cart activity yet.</div>
            ) : (
              data.top_cart_products.map((row) => (
                <div key={`${row.path}-${row.title}`} className="la-list-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="path" title={row.title}>{row.title}</div>
                    <div className="la-bar-wrap">
                      <div
                        className="la-bar"
                        style={{ width: `${Math.round((row.adds / maxCartAdds) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="count">{row.adds}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="la-card">
          <div className="la-panel-head">
            <h6>
              <Eye size={16} color="#ea580c" /> Top pages
            </h6>
            <span className="la-hint" style={{ margin: 0 }}>{rangeLabel}</span>
          </div>
          <div className="la-panel-body">
            {!data?.top_pages?.length ? (
              <div className="la-empty">No pages in this range.</div>
            ) : (
              data.top_pages.map((row) => (
                <div key={row.path} className="la-list-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="path" title={row.path}>{row.path}</div>
                    <div className="la-bar-wrap">
                      <div
                        className="la-bar"
                        style={{ width: `${Math.round((row.views / maxPageViews) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="count">{row.views}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="la-card">
        <div className="la-panel-head">
          <h6>
            <Activity size={16} color="#ea580c" /> Activity feed
          </h6>
          <span className="la-hint" style={{ margin: 0 }}>{rangeLabel}</span>
        </div>
        <div className="la-panel-body la-feed">
          {!data?.recent?.length ? (
            <div className="la-empty">Waiting for activity…</div>
          ) : (
            data.recent.map((ev) => {
              const meta = eventMeta(ev.event_type);
              const title =
                ev.event_type === 'add_to_cart' || ev.event_type === 'purchase'
                  ? ev.title || ev.path
                  : ev.path;
              const canOpen =
                Boolean(ev.product_id) ||
                /^\/product\//i.test(String(ev.path || '')) ||
                ev.event_type === 'add_to_cart';
              return (
                <div
                  key={ev.id}
                  className={`la-feed-item${canOpen ? ' clickable' : ''}`}
                  role={canOpen ? 'button' : undefined}
                  tabIndex={canOpen ? 0 : undefined}
                  onClick={canOpen ? () => openProductModal(ev) : undefined}
                  onKeyDown={
                    canOpen
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProductModal(ev);
                          }
                        }
                      : undefined
                  }
                >
                  <span className={`la-badge ${meta.className}`}>{meta.label}</span>
                  <div className="la-feed-main">
                    <div className="title" title={canOpen ? `${title} — click for details` : title}>
                      {title}
                    </div>
                    <div className="meta">
                      {formatCountry(ev.country)}
                      {ev.city ? ` · ${ev.city}` : ''}
                      {canOpen ? ' · View product' : ''}
                    </div>
                  </div>
                  <div className="la-feed-time">
                    {ev.at ? new Date(ev.at).toLocaleString() : ''}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {modalOpen ? (
        <div
          className="la-modal-backdrop"
          onClick={closeProductModal}
          role="presentation"
        >
          <div
            className="la-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Product details"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="la-modal-head">
              <h5>{modalProduct?.name || 'Product details'}</h5>
              <button type="button" className="la-modal-close" onClick={closeProductModal} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="la-modal-body">
              {modalLoading ? (
                <div className="la-modal-loading">Loading product…</div>
              ) : null}
              {!modalLoading && modalError ? (
                <div className="la-modal-error">{modalError}</div>
              ) : null}
              {!modalLoading && modalProduct ? (
                <>
                  <img
                    className="la-modal-img"
                    src={productImage(modalProduct)}
                    alt={modalProduct.name || 'Product'}
                  />
                  <div className="la-modal-grid">
                    <div className="la-modal-field">
                      <label>Price</label>
                      <div>{money(modalProduct.price ?? modalProduct.sale_price)}</div>
                    </div>
                    <div className="la-modal-field">
                      <label>Stock</label>
                      <div>
                        {modalProduct.stock_quantity != null
                          ? modalProduct.stock_quantity
                          : modalProduct.stock != null
                            ? modalProduct.stock
                            : '—'}
                      </div>
                    </div>
                    <div className="la-modal-field">
                      <label>SKU</label>
                      <div>{modalProduct.sku || '—'}</div>
                    </div>
                    <div className="la-modal-field">
                      <label>Status</label>
                      <div>{modalProduct.is_active ? 'Active' : 'Inactive'}</div>
                    </div>
                    <div className="la-modal-field">
                      <label>Category</label>
                      <div>
                        {modalProduct.category?.name ||
                          modalProduct.Category?.name ||
                          modalProduct.category_name ||
                          '—'}
                      </div>
                    </div>
                    <div className="la-modal-field">
                      <label>ID</label>
                      <div>{modalProduct.id}</div>
                    </div>
                  </div>
                  {modalProduct.description ? (
                    <div className="la-modal-desc">{modalProduct.description}</div>
                  ) : null}
                  <div className="la-modal-actions">
                    <a
                      className="la-btn-primary"
                      href={`/product/${modalProduct.slug || modalProduct.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open on store
                    </a>
                    <button type="button" className="la-btn-secondary" onClick={closeProductModal}>
                      Close
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default LiveAnalytics;
