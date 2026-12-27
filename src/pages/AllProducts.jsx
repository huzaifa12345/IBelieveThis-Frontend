import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShoppingCart, ArrowRight, Loader2, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { themeApi } from '../services/themeApi';
import toast from 'react-hot-toast';
import LazySideDrawer from '../components/LazySideDrawer';
import { useClearLcpPageShell } from '../hooks/useClearLcpPageShell';
import { cardImage, cardSrcSet, PRODUCT_CARD_SIZES } from '../utils/cloudinary';
import { readInitialAllProducts } from '../utils/initialData';
import TopBar from '../components/TopBar';
import DeferredFooter from '../components/DeferredFooter';
import FilterBar from '../components/FilterBar';
import { productPath, setPageSeo, injectJsonLd, removeJsonLd, absoluteUrl, buildItemListSchema } from '../utils/seo';
import { useCardAddToCart } from '../hooks/useCardAddToCart';
import { productHasSale, productDiscountPercent, toMoney } from '../utils/cartHelpers';
import { buildMetaDescription } from '../utils/textSeo';
import { useStoreSettings } from '../hooks/useStoreSettings';
import '../assets/css/AllProducts.css';

const FILTER_PARAM_KEYS = ['search', 'sort', 'sortBy', 'minPrice', 'maxPrice', 'priceMin', 'priceMax', 'page', 'category'];

const AllProducts = () => {
  useClearLcpPageShell();
  const navigate = useNavigate();
  const { handleAddToCart } = useCardAddToCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useStoreSettings();
  const bootCatalog = readInitialAllProducts();

  const [products, setProducts] = useState(bootCatalog?.products || []);
  const [loading, setLoading] = useState(!(bootCatalog?.products?.length));
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState(bootCatalog?.pagination || {});
  const [viewMode, setViewMode] = useState('grid');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [gridReady, setGridReady] = useState(false);
  const [imagesReady, setImagesReady] = useState(false);
  const [cardsReady, setCardsReady] = useState(false);

  useEffect(() => {
    const hasFilterParams =
      FILTER_PARAM_KEYS.some((key) => {
        const value = searchParams.get(key);
        return value != null && String(value).trim() !== '';
      }) ||
      searchQuery ||
      priceMin !== '' ||
      priceMax !== '' ||
      currentPage > 1 ||
      (sortBy && sortBy !== 'created_at');

    const query = searchParams.toString();
    const path = hasFilterParams && query ? `/all-products?${query}` : '/all-products';
    setPageSeo({
      title: 'Shop All Products',
      description: buildMetaDescription(
        'Browse the full IBelieveThis catalog — motorcycle guardian bells, biker boots, jackets, riding gloves, cowboy hats and patches.',
        { settings }
      ),
      path,
      robots: hasFilterParams
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large',
    });
  }, [searchParams, searchQuery, sortBy, currentPage, priceMin, priceMax, settings]);

  useEffect(() => {
    if (!products.length) {
      removeJsonLd('seo-itemlist-jsonld');
      return undefined;
    }
    injectJsonLd(
      'seo-itemlist-jsonld',
      buildItemListSchema(
        products.map((p) => ({
          name: p.name,
          url: absoluteUrl(productPath(p)),
          image: (p.images && p.images[0]) || p.image_url,
        })),
        { name: 'All products', url: absoluteUrl('/all-products') }
      )
    );
    return () => removeJsonLd('seo-itemlist-jsonld');
  }, [products]);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    if (q !== searchQuery) {
      setSearchQuery(q);
      setCurrentPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const seeded = readInitialAllProducts();
    const unfiltered =
      currentPage === 1 &&
      !searchQuery &&
      sortBy === 'created_at' &&
      priceMin === '' &&
      priceMax === '';
    // First catalog paint already has prerendered products; skip the duplicate request.
    if (unfiltered && seeded?.products?.length) {
      setProducts(seeded.products);
      setPagination(seeded.pagination || {});
      setLoading(false);
      return undefined;
    }
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const params = {
          page: currentPage,
          limit: 12,
          sortBy,
          search: searchQuery,
          ...(priceMin !== '' && { minPrice: priceMin }),
          ...(priceMax !== '' && { maxPrice: priceMax }),
        };
        const data = await themeApi.getProducts(params);
        if (cancelled) return;
        setProducts(data.products || []);
        setPagination(data.pagination || {});
      } catch (error) {
        if (!cancelled) toast.error('Failed to load products');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, [searchQuery, sortBy, currentPage, priceMin, priceMax]);

  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setGridReady(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);

  useEffect(() => {
    if (!gridReady) return undefined;
    let timeoutId = 0;
    const reveal = () => setImagesReady(true);
    timeoutId = window.setTimeout(() => {
      reveal();
      setCardsReady(true);
    }, 1600);
    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [gridReady]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    const q = searchQuery.trim();
    q ? setSearchParams({ search: q }) : setSearchParams({});
  };

  const setPriceRange = (range) => {
    setPriceMin(range?.min ?? '');
    setPriceMax(range?.max ?? '');
    setCurrentPage(1);
  };

  const ProductCard = ({ product, viewMode }) => (
    <div className={`item-card ${viewMode === 'list' ? 'list-card' : ''}`}>
      <div className="item-thumb" onClick={() => navigate(productPath(product))}>
        {product.__lcp || imagesReady ? (
        <img
          src={cardImage(product.images?.[0] || product.image_url) || product.images?.[0] || product.image_url || '/placeholder.png'}
          srcSet={cardSrcSet(product.images?.[0] || product.image_url)}
          sizes={PRODUCT_CARD_SIZES}
          width={300}
          height={300}
          alt={product.name}
          loading={product.__lcp ? 'eager' : 'lazy'}
          fetchPriority={product.__lcp ? 'high' : 'low'}
          decoding="async"
        />
        ) : (
          <div className="item-thumb-ph" aria-hidden="true" style={{ width: '100%', aspectRatio: '1 / 1', background: '#f8fafc' }} />
        )}
        {productHasSale(product) && (
          <div className="discount-badge-image">
            -{productDiscountPercent(product)}%
          </div>
        )}
        {product.reviewCount > 0 ? (
          <div
            className="rating-badge-image"
            title={`${product.averageRating} from ${product.reviewCount} review${product.reviewCount === 1 ? '' : 's'}`}
          >
            <Star size={11} className="rating-badge-star" fill="#fbbf24" />
            <span className="rating-badge-score">{product.averageRating}</span>
            <span className="rating-badge-count">({product.reviewCount})</span>
          </div>
        ) : null}
        <div className="item-overlay">
          <button
            type="button"
            onClick={(e) => handleAddToCart(product, e)}
            className="circle-btn"
          >
            <ShoppingCart />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(productPath(product));
            }}
            className="circle-btn"
          >
            <ArrowRight />
          </button>
        </div>
      </div>

      <div className="item-details">
        <div className="item-meta">
          <h5 className="item-name" title={product.name}>
            {product.name}
          </h5>
          <div className="item-pricing">
            {productHasSale(product) ? (
              <>
                <span className="price-original">${toMoney(product.price).toFixed(2)}</span>
                <span className="price-now">${toMoney(product.discount_price).toFixed(2)}</span>
              </>
            ) : (
              <span className="price-now">${toMoney(product.price).toFixed(2)}</span>
            )}
          </div>
          <button type="button" className="card-buy-btn" onClick={(e) => handleAddToCart(product, e)}>
            Add to Cart
          </button>
        </div>
        <div className="item-inline-actions">
          <button
            type="button"
            onClick={(e) => handleAddToCart(product, e)}
            className="circle-btn item-inline-btn"
          >
            <ShoppingCart />
          </button>
          <button
            type="button"
            onClick={() => navigate(productPath(product))}
            className="circle-btn item-inline-btn"
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="ap-page-wrapper">
      <TopBar
        onMenuToggle={() => setSideDrawerOpen(true)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        handleSearch={handleSearch}
      />
      <LazySideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />

      <FilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSearch={() => setCurrentPage(1)}
        sortBy={sortBy}
        setSortBy={setSortBy}
        viewMode={viewMode}
        setViewMode={setViewMode}
        priceRange={{ min: priceMin, max: priceMax }}
        setPriceRange={setPriceRange}
        onApplyFilters={() => setCurrentPage(1)}
      />

      <div className="container py-5 ap-catalog">
        {loading ? (
          <div className="text-center py-5">
            <Loader2 className="animate-spin text-navy mx-auto" size={40} />
            <p className="mt-3 fw-bold text-muted">Loading Catalog...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-5">
            <h4 className="text-muted">No products found</h4>
            <p>Try adjusting your search or price filters</p>
          </div>
        ) : !gridReady ? (
          <div className="ap-catalog-slot" aria-hidden="true" style={{ minHeight: '70vh' }} />
        ) : (
          <>
            <div
              className={`product-grid-modern ${viewMode === 'list' ? 'list-view' : ''}`}
              style={cardsReady ? undefined : { minHeight: `${Math.ceil(products.length / 2) * 420}px` }}
            >
              {(cardsReady ? products : products.slice(0, 2)).map((product, index) => (
                <ProductCard product={{ ...product, __lcp: index === 0 }} viewMode={viewMode} key={product.id} />
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="ap-pagination-wrap mt-5">
                <button
                  className="ap-page-nav-btn"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => prev - 1)}
                >
                  <ChevronLeft size={20} />
                </button>

                {[...Array(pagination.pages)].map((_, i) => (
                  <button
                    key={i}
                    className={`ap-page-num ${currentPage === i + 1 ? 'active' : ''}`}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}

                <button
                  className="ap-page-nav-btn"
                  disabled={currentPage === pagination.pages}
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {gridReady ? <DeferredFooter /> : <div className="ts-footer-slot" style={{ minHeight: 280 }} aria-hidden="true" />}
    </div>
  );
};

export default AllProducts;
