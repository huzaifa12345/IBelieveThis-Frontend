import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    FaSearch, FaShoppingCart, 
    FaArrowRight, FaStar, FaChevronLeft, FaChevronRight 
} from 'react-icons/fa';
import { themeApi } from '../services/themeApi';
import websiteSettingsApi from '../services/websiteSettingsApi';
import toast from 'react-hot-toast';
import TopBar from '../components/TopBar'; 
import ThemeFooter from '../components/ThemeFooter';
import { productPath, categoryPath, setPageSeo, injectJsonLd, removeJsonLd, SITE_NAME, SITE_URL, SITE_TAGLINE, buildOrganizationSchema } from '../utils/seo';
import { cardImage, cardSrcSet, heroImage, heroSrcSet } from '../utils/cloudinary';
import { useCardAddToCart } from '../hooks/useCardAddToCart';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { whenPageStylesReady } from '../utils/mainCssReady';
import { productHasSale, productDiscountPercent, toMoney } from '../utils/cartHelpers';

import '../assets/css/ThemeHome.css';

const SideDrawer = lazy(() => import('../components/SideDrawer'));

const DEFAULT_HERO = {
  image: '',
  title: 'Biker Gear & Motorcycle Guardian Bells | IBelieveThis',
  description: 'Motorcycle guardian bells, biker boots, jackets and riding gloves. Ships from the USA.',
};

function readBootstrapHero() {
  if (typeof window === 'undefined') return null;
  const boot = window.__HERO_BOOTSTRAP__;
  if (boot?.image) {
    return {
      image: boot.image,
      title: boot.title || DEFAULT_HERO.title,
      description: boot.description || DEFAULT_HERO.description,
    };
  }
  return null;
}

function slidesFromHeroSettings(heroSettings) {
  const slides = [];
  for (let i = 1; i <= 4; i++) {
    const imageSetting = heroSettings.find((s) => s.key === `hero_slide_${i}`);
    const titleSetting = heroSettings.find((s) => s.key === `hero_title_${i}`);
    const descSetting = heroSettings.find((s) => s.key === `hero_description_${i}`);
    if (imageSetting?.value) {
      slides.push({
        image: imageSetting.value,
        title: titleSetting?.value || `Slide ${i}`,
        description: descSetting?.value || '',
      });
    }
  }
  return slides;
}

const ThemeHome = () => {
    const navigate = useNavigate();
    const { handleAddToCart } = useCardAddToCart();
    const { settings } = useStoreSettings();
    const [categories, setCategories] = useState([]);
    const [productsByCategory, setProductsByCategory] = useState({});
    const [catalogLoading, setCatalogLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [heroReady, setHeroReady] = useState(false);
    const [heroSlides, setHeroSlides] = useState(() => {
      const boot = readBootstrapHero();
      return boot ? [boot] : [DEFAULT_HERO];
    });

    useEffect(() => {
        setPageSeo({
            title: 'Biker Gear & Motorcycle Guardian Bells | IBelieveThis',
            description: SITE_TAGLINE,
            path: '/',
        });

        injectJsonLd('seo-org-jsonld', buildOrganizationSchema(settings));

        injectJsonLd('seo-website-jsonld', {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE_NAME,
            url: SITE_URL,
            inLanguage: 'en-US',
            potentialAction: {
                '@type': 'SearchAction',
                target: `${SITE_URL}/all-products?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
            },
        });

        return () => {
            removeJsonLd('seo-org-jsonld');
            removeJsonLd('seo-website-jsonld');
        };
    }, [settings]);

    // No hero image → unblock catalog / shell immediately
    useEffect(() => {
        if (!heroSlides[0]?.image) setHeroReady(true);
    }, [heroSlides]);

    // Drop fixed LCP shell only after React hero has painted and the main stylesheet is applied
    useEffect(() => {
        const shell = document.getElementById('lcp-hero-shell');
        if (!shell) return undefined;
        let cancelled = false;
        const drop = () => {
            if (!cancelled) shell.remove();
        };
        if (heroReady) {
            let painted = false;
            let cssReady = false;
            const tryDrop = () => {
                if (painted && cssReady) drop();
            };
            const markPainted = () => {
                painted = true;
                tryDrop();
            };
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => requestAnimationFrame(markPainted));
            } else {
                markPainted();
            }
            whenPageStylesReady().then(() => {
                cssReady = true;
                tryDrop();
            });
        }
        // Failsafe: never leave the overlay stuck
        const t = window.setTimeout(() => {
            whenPageStylesReady(2000).then(() => {
                drop();
                setHeroReady(true);
            });
        }, 4000);
        return () => {
            cancelled = true;
            window.clearTimeout(t);
        };
    }, [heroReady]);

    // Hero settings — if bootstrap exists, wait for LCP before API (bandwidth)
    useEffect(() => {
        let cancelled = false;
        const hasBoot = Boolean(readBootstrapHero()?.image);
        const fetchHeroSlides = async () => {
            try {
                const response = await websiteSettingsApi.getWebsiteSettings();
                if (cancelled) return;
                if (response.success && response.data?.hero) {
                    const slides = slidesFromHeroSettings(response.data.hero);
                    if (slides.length > 0) {
                        setHeroSlides(slides);
                        return;
                    }
                }
                if (!readBootstrapHero()?.image) {
                    setHeroSlides([DEFAULT_HERO]);
                }
            } catch (error) {
                console.error('Error fetching hero slides:', error);
            }
        };
        if (hasBoot && !heroReady) return undefined;
        const delay = hasBoot ? 100 : 0;
        const t = window.setTimeout(fetchHeroSlides, delay);
        return () => {
            cancelled = true;
            window.clearTimeout(t);
        };
    }, [heroReady]);

    const handleNextSlide = useCallback(() => {
        setCurrentSlide((prev) => (prev + 1) % Math.max(heroSlides.length, 1));
    }, [heroSlides.length]);

    const handlePrevSlide = useCallback(() => {
        setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % Math.max(heroSlides.length, 1));
    }, [heroSlides.length]);

    // Auto-advance only after LCP image has painted
    useEffect(() => {
        if (!heroReady || heroSlides.length < 2) return undefined;
        const interval = setInterval(handleNextSlide, 6000);
        return () => clearInterval(interval);
    }, [heroReady, heroSlides.length, handleNextSlide]);

    // Catalog + product images wait until LCP hero has painted (frees Slow 4G bandwidth)
    useEffect(() => {
        if (!heroReady) return undefined;
        let cancelled = false;
        const fetchData = async () => {
            try {
                setCatalogLoading(true);
                const categoriesData = await themeApi.getCategories();
                if (cancelled || !categoriesData || !Array.isArray(categoriesData)) return;

                const activeCategories = categoriesData.filter((cat) => cat.is_active);
                setCategories(activeCategories);

                const productsData = {};
                await Promise.all(
                    activeCategories.map(async (category) => {
                        const response = await themeApi.getProductsByCategory(category.id);
                        const products = response.products || response || [];
                        productsData[category.id] = products.slice(0, 4);
                    })
                );
                if (!cancelled) setProductsByCategory(productsData);
            } catch (error) {
                console.error('Error:', error);
                if (!cancelled) toast.error('Failed to load products');
            } finally {
                if (!cancelled) setCatalogLoading(false);
            }
        };
        const t = window.setTimeout(fetchData, 50);
        return () => {
            cancelled = true;
            window.clearTimeout(t);
        };
    }, [heroReady]);

    const slide = heroSlides[currentSlide] || heroSlides[0] || DEFAULT_HERO;
    const isFirstPaintSlide = currentSlide === 0;
    const heroSrc = heroImage(slide.image, 640) || slide.image;
    const heroSet = slide.image ? heroSrcSet(slide.image) : undefined;

    return (
        <div className="home-modern-layout">
            <TopBar 
                onMenuToggle={() => setSideDrawerOpen(true)}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                handleSearch={(e) => {
                    e.preventDefault();
                    if (searchQuery.trim()) navigate(`/all-products?search=${searchQuery}`);
                }}
            />

            <section className="hero-wrapper">
                <div className="container position-relative">
                    {heroSlides.length > 1 && (
                      <>
                        <button type="button" className="slider-arrow prev-arrow" onClick={handlePrevSlide} aria-label="Previous slide">
                            <FaChevronLeft />
                        </button>
                        <button type="button" className="slider-arrow next-arrow" onClick={handleNextSlide} aria-label="Next slide">
                            <FaChevronRight />
                        </button>
                      </>
                    )}

                    <div className="hero-grid">
                        <div className="hero-info-col">
                            <span className="hero-tag">Premium Quality • Professional Grade</span>
                            <h1 className="hero-title">
                              {(slide.title || '').replace(/Charlie Bells/gi, 'IBelieveThis')}
                            </h1>
                            <p className="hero-desc">
                              {(slide.description || '').replace(/Charlie Bells/gi, 'IBelieveThis')}
                            </p>
                            <div className="hero-btns">
                                <Link to="/all-products" className="btn-main">Shop Now <FaArrowRight /></Link>
                                <Link to="/all-products" className="btn-sec">View Catalog</Link>
                            </div>
                        </div>

                        <div className="hero-visual-col">
                            <div className="image-frame">
                                {/* Plain <img> — no fade/scale animation (delays LCP) */}
                                {heroSrc ? (
                                  <img
                                    key={slide.image || currentSlide}
                                    src={heroSrc}
                                    srcSet={isFirstPaintSlide ? undefined : heroSet}
                                    sizes="(max-width: 768px) 100vw, 50vw"
                                    alt={slide.title || 'IBelieveThis hero'}
                                    width={640}
                                    height={427}
                                    fetchPriority={isFirstPaintSlide ? 'high' : 'auto'}
                                    loading={isFirstPaintSlide ? 'eager' : 'lazy'}
                                    decoding="async"
                                    className="hero-img"
                                    ref={(el) => {
                                      if (!isFirstPaintSlide || !el) return;
                                      if (el.complete) setHeroReady(true);
                                    }}
                                    onLoad={() => {
                                      if (isFirstPaintSlide) setHeroReady(true);
                                    }}
                                  />
                                ) : (
                                  <div className="hero-img hero-img-placeholder" aria-hidden="true" />
                                )}
                                <div className="floating-badge">
                                    <FaStar /> <span>Ships from the USA</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    {heroSlides.length > 1 && (
                      <div className="hero-dots">
                          {heroSlides.map((_, i) => (
                              <button
                                type="button"
                                key={i}
                                className={`dot ${i === currentSlide ? 'active' : ''}`}
                                onClick={() => setCurrentSlide(i)}
                                aria-label={`Go to slide ${i + 1}`}
                              />
                          ))}
                      </div>
                    )}
                </div>
            </section>

            <section className="content-area container">
                {catalogLoading ? (
                  <div className="home-catalog-skeleton" aria-busy="true" aria-label="Loading products">
                    <div className="home-skel-block" />
                    <div className="home-skel-block" />
                  </div>
                ) : (
                  categories.map((category) => (
                    <div key={category.id} className="category-group">
                        <div className="group-header">
                            <div>
                                <h2 className="group-title">
                                  <Link to={categoryPath(category)} className="text-decoration-none" style={{ color: 'inherit' }}>
                                    {category.name}
                                  </Link>
                                </h2>
                                <div className="title-line"></div>
                            </div>
                            <Link to={categoryPath(category)} className="view-link">Explore All</Link>
                        </div>

                        <div className="product-grid-modern">
                            {productsByCategory[category.id]?.map((product) => {
                              const img = product.images?.[0] || product.image_url;
                              return (
                                <div key={product.id} className="item-card">
                                    <div className="item-thumb">
                                        <img
                                          src={cardImage(img) || img || '/placeholder.png'}
                                          srcSet={cardSrcSet(img)}
                                          sizes="(max-width: 768px) 45vw, 22vw"
                                          width={300}
                                          height={300}
                                          loading="lazy"
                                          decoding="async"
                                          alt={product.name}
                                        />
                                        {productHasSale(product) && (
                                            <div className="discount-badge-image">
                                                -{productDiscountPercent(product)}%
                                            </div>
                                        )}
                                        {product.reviewCount > 0 ? (
                                            <div className="rating-badge-image" title={`${product.averageRating} from ${product.reviewCount} review${product.reviewCount === 1 ? '' : 's'}`}>
                                                <FaStar className="rating-badge-star" />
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
                                              <FaShoppingCart />
                                            </button>
                                            <button type="button" onClick={() => navigate(productPath(product))} className="circle-btn"><FaSearch /></button>
                                        </div>
                                    </div>
                                    <div className="item-details">
                                        <h3 className="item-name">{product.name}</h3>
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
                                        <button type="button" onClick={(e) => handleAddToCart(product, e)} className="card-buy-btn">Add to Cart</button>
                                    </div>
                                </div>
                              );
                            })}
                        </div>
                    </div>
                  ))
                )}
            </section>

            <ThemeFooter />
            {sideDrawerOpen ? (
              <Suspense fallback={null}>
                <SideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />
              </Suspense>
            ) : null}
        </div>
    );
};

export default ThemeHome;
