// import { useState, useEffect } from 'react';
// import { useParams, Link, useNavigate } from 'react-router-dom';
// import { motion } from 'framer-motion';
// import { FaStar, FaTruck, FaShoppingCart, FaShieldAlt, FaInfoCircle, FaCheckCircle } from 'react-icons/fa';
// import { ShoppingCart, Star, Truck, Shield } from 'lucide-react';
// import { themeApi } from '../services/themeApi';
// import toast from 'react-hot-toast';
// import SideDrawer from '../components/SideDrawer';
// import { useCart } from '../context/CartContext';
// import { useLogo } from '../context/LogoContext';
// import TopBar from '../components/TopBar';
// import ThemeFooter from '../components/ThemeFooter';
// import '../assets/css/ThemeProductDetail.css';

// const ThemeProductDetail = () => {
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const { addToCart } = useCart();
//   const [product, setProduct] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [quantity, setQuantity] = useState(1);
//   const [selectedImage, setSelectedImage] = useState(0);
//   const [selectedSize, setSelectedSize] = useState('');
//   const [sizes, setSizes] = useState([]);
//   const [reviews, setReviews] = useState([]);
//   const [reviewsLoading, setReviewsLoading] = useState(true);
//   const [reviewForm, setReviewForm] = useState({ name: '', rating: '', comment: '', review_images: [] });
//   const [sideDrawerOpen, setSideDrawerOpen] = useState(false);

//   const themeColor = "#001d3d"; // Navy Blue

//   useEffect(() => {
//     fetchProduct();
//     fetchSizes();
//   }, [id]);

//   const fetchSizes = async () => {
//     try {
//       const sizesData = await themeApi.getSizes();
//       setSizes(sizesData);
//     } catch (error) {
//       setSizes([
//         { id: 1, size: '500ml' }, { id: 2, size: '1L' }, { id: 3, size: '5L' },
//         { id: 4, size: '10L' }, { id: 5, size: '25L' }, { id: 6, size: '50L' }
//       ]);
//     }
//   };

//   useEffect(() => {
//     const fetchReviews = async () => {
//       setReviewsLoading(true);
//       try {
//         const reviewsData = await themeApi.getProductReviews(id);
//         setReviews(reviewsData?.reviews || []);
//       } catch (error) {
//         setReviews([]);
//       } finally {
//         setReviewsLoading(false);
//       }
//     };
//     if (id) fetchReviews();
//   }, [id]);

//   const fetchProduct = async () => {
//     try {
//       setLoading(true);
//       const productData = await themeApi.getProductById(id);
//       setProduct(productData);
      
//       // Set selected image to first image if available
//       if (productData.images && productData.images.length > 0) {
//         setSelectedImage(0);
//       }
//     } catch (error) {
//       toast.error('Failed to load product');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleAddToCart = () => {
//     // if (!selectedSize) {
//     //   toast.error('Please select a size first');
//     //   return;
//     // }
//     addToCart({ 
//       ...product, 
//       selectedSize, 
//       price: product.discount_price || product.price 
//     }, quantity);
//     toast.success(`${product.name} added to cart!`);
//   };

//   const handleBuyNow = () => {
//     addToCart({ 
//       ...product, 
//       selectedSize, 
//       price: product.discount_price || product.price 
//     }, quantity);
//     navigate('/checkout');
//   };

//   const handleReviewSubmit = async (e) => {
//     e.preventDefault();
    
//     // Debug: Log form data before processing
//     console.log('Review form submitted');
//     console.log('Form elements:', e.target);
    
//     // Get form data
//     const formData = new FormData(e.target);
//     const name = formData.get('name');
//     const rating = formData.get('rating');
//     const comment = formData.get('comment');
    
//     // Debug: Log extracted data
//     console.log('Extracted form data:', { name, rating, comment });
    
//     // Validation
//     if (!name || !rating || !comment) {
//       console.error('Validation failed - Missing fields:', { name: !!name, rating: !!rating, comment: !!comment });
//       toast.error('Please fill in all required fields');
//       return;
//     }
    
//     const ratingValue = parseInt(rating);
//     if (isNaN(ratingValue) || ratingValue < 1 || ratingValue > 5) {
//       console.error('Validation failed - Invalid rating:', ratingValue);
//       toast.error('Please select a valid rating between 1 and 5');
//       return;
//     }
    
//     try {
//       const reviewData = {
//         customer_name: name.trim(),
//         rating: ratingValue,
//         comment: comment.trim(),
//         product_id: id
//       };
      
//       console.log('Submitting review:', reviewData);
//       await themeApi.createReview(reviewData);
//       toast.success('Review submitted successfully!');
      
//       // Reset form
//       e.target.reset();
      
//       // Refresh reviews
//       const reviewsData = await themeApi.getProductReviews(id);
//       setReviews(reviewsData?.reviews || []);
      
//     } catch (error) {
//       console.error('Review submission error:', error);
//       toast.error('Failed to submit review: ' + (error.response?.data?.error || error.message));
//     }
//   };

//   if (loading) return (
//     <div className="loader-container d-flex justify-content-center align-items-center vh-100">
//       <div className="spinner-border text-primary" role="status"></div>
//     </div>
//   );

//   return (
//     <div className="detail-page-wrapper">
//       <header className="modern-header"><TopBar onMenuToggle={() => setSideDrawerOpen(true)} /></header>
//       <SideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />

//       <div className="container py-5">
//         <div className="row g-5">
//           {/* Images Section */}
//           <div className="col-lg-6">
//             <div className="image-main-card">
//               <div className="main-view-img">
//                 <img 
//                   src={product.images?.[selectedImage] || product.image_url || '/placeholder.png'} 
//                   alt={product.name} className="img-fluid" 
//                 />
//               </div>
//               <div className="thumb-row mt-3 d-flex gap-2">
//                 {(product.images && product.images.length > 0 ? product.images : [product.image_url]).map((img, i) => (
//                   <img key={i} src={img} className={`thumb-img ${selectedImage === i ? 'active' : ''}`} 
//                   onClick={() => setSelectedImage(i)} />
//                 ))}
//               </div>
//             </div>
//           </div>

//           {/* Details Section */}
//           <div className="col-lg-6">
//             <div className="product-content-box">
//               <span className="category-badge">Home Care & Cleaning Product</span>
//               <h1 className="product-main-title">{product.name}</h1>
              
//               <div className="d-flex align-items-center gap-2 mb-3">
//                 <div className="star-rating-box">
//                   {[...Array(5)].map((_, s) => (
//                     <FaStar 
//                       key={s} 
//                       className="me-1" 
//                       color={reviews.length > 0 ? (s < Math.round(reviews.reduce((a,b)=>a+b.rating,0)/reviews.length)) ? "#ffc300" : "#e0e0e0" : "#e0e0e0"} 
//                     />
//                   ))}
//                   <span className="ms-2">{reviews.length > 0 ? (reviews.reduce((a,b)=>a+b.rating,0)/reviews.length).toFixed(1) : "N/A"}</span>
//                 </div>
//                 <span className="text-muted">({reviews.length} Verified Reviews)</span>
//               </div>

//               <div className="price-display mb-4">
//                 {product.discount_price && product.discount_price < product.price ? (
//                   <>
//                     <span className="original-price-tag">${product.price}</span>
//                     <span className="price-tag">${product.discount_price}</span>
//                     <span className="discount-badge">
//                       {Math.round(((product.price - product.discount_price) / product.price) * 100)}% OFF
//                     </span>
//                   </>
//                 ) : (
//                   <span className="price-tag">${product.price}</span>
//                 )}
//               </div>

//               <div className="spec-card mb-4">
//                 <p><strong>SKU:</strong> {product.sku || 'IND-786'}</p>
//                 {product.barcode && (
//                   <p><strong>Barcode:</strong> <code style={{ backgroundColor: '#f0f0f0', padding: '4px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>{product.barcode}</code></p>
//                 )}
//                 <p className="description-text">{product.description}</p>
//               </div>

//               {/* <div className="size-selector-wrap mb-4">
//                 <label className="fw-bold mb-2 d-block">SELECT PACKAGING SIZE</label>
//                 <div className="d-flex flex-wrap gap-2">
//                   {(product.sizes?.length > 0 ? product.sizes : sizes).map((s, i) => (
//                     <button 
//                       key={i} 
//                       className={`btn size-btn ${selectedSize === s.size ? 'active' : ''}`}
//                       onClick={() => setSelectedSize(s.size)}
//                     >
//                       {s.size}
//                     </button>
//                   ))}
//                 </div>
//               </div> */}

//               <div className="action-row mb-5">
//                 <div className="qty-input">
//                   <button onClick={() => setQuantity(q => Math.max(1, q-1))}>-</button>
//                   <input type="number" value={quantity} readOnly />
//                   <button onClick={() => setQuantity(q => q+1)}>+</button>
//                 </div>
//                 <div className="action-buttons">
//                   <button className="btn btn-add-cart" onClick={handleAddToCart}>
//                     <ShoppingCart className="me-2" size={20} /> ADD TO CART
//                   </button>
//                   <button className="btn btn-buy-now" onClick={handleBuyNow}>
//                     Buy Now
//                   </button>
//                 </div>
//               </div>

//               <div className="trust-grid row g-3">
//                 <div className="col-6"><div className="trust-item"><FaTruck /> <span>Fast Delivery</span></div></div>
//                 <div className="col-6"><div className="trust-item"><FaShieldAlt /> <span>Quality Lab Tested</span></div></div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Reviews Section */}
//         <div className="row mt-5">
//           <div className="col-12">
//             <div className="review-section-card">
//               <h3 className="section-heading mb-4 text-center">Customer Satisfaction</h3>
//               <div className="row g-4">
//                 <div className="col-md-4">
//                   <div className="write-review-card">
//                     <h5>Post a Review</h5>
//                     <form onSubmit={handleReviewSubmit}>
//                       <input type="text" name="name" className="form-control mb-2" placeholder="Your Name" required />
//                       <select name="rating" className="form-control mb-2" required>
//                         <option value="">Select Rating</option>
//                         <option value="5">5 Stars - Excellent</option>
//                         <option value="4">4 Stars - Good</option>
//                         <option value="3">3 Stars - Average</option>
//                         <option value="2">2 Stars - Poor</option>
//                         <option value="1">1 Star - Very Poor</option>
//                       </select>
//                       <textarea name="comment" className="form-control mb-3" placeholder="Share your experience..." rows="3" required></textarea>
//                       <button className="btn btn-submit-review w-100">Submit Review</button>
//                     </form>
//                   </div>
//                 </div>
//                 {/* --- Reviews Display Area --- */}
//                 <div className="col-md-8">
//                   {reviews.length === 0 ? (
//                     <div className="empty-reviews p-5 text-center">
//                       <p className="mb-0 text-muted">No reviews yet. Be the first to rate this product!</p>
//                     </div>
//                   ) : (
//                     <div className="reviews-scroll-area">
//                       {reviews.map((r, i) => (
//                         <div key={i} className="review-card-modern mb-3">
//                           <div className="d-flex justify-content-between align-items-start">
//                             <div className="d-flex align-items-center gap-3">
//                               <div className="user-avatar-circle">
//                                 {r.customer_name.charAt(0).toUpperCase()}
//                               </div>
//                               <div>
//                                 <h6 className="mb-0 fw-bold text-navy">
//                                   {r.customer_name} 
//                                   <span className="verified-badge-text">
//                                     <FaCheckCircle className="ms-1" /> Verified Buyer
//                                   </span>
//                                 </h6>
//                                 <small className="text-muted">Purchased recently</small>
//                               </div>
//                             </div>
//                             <div className="stars-wrapper">
//                               {[...Array(5)].map((_, s) => (
//                                 <FaStar 
//                                   key={s} 
//                                   size={14} 
//                                   color={s < r.rating ? "#ffc300" : "#e0e0e0"} 
//                                 />
//                               ))}
//                             </div>
//                           </div>
//                           <div className="review-content-body mt-3">
//                             <p className="mb-0">{r.comment}</p>
//                           </div>
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//       <ThemeFooter />
//     </div>
//   );
// };

// export default ThemeProductDetail;



import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { readInitialProduct } from '../utils/initialData';
import { useClearLcpPageShell, useClearLcpProductShell } from '../hooks/useClearLcpPageShell';
import { FaStar, FaTruck, FaShoppingCart, FaShieldAlt, FaInfoCircle, FaCheckCircle, FaUndo, FaLock, FaSearch, FaArrowRight } from 'react-icons/fa';
import { ShoppingCart, Star, Truck, Shield } from 'lucide-react';
import { themeApi } from '../services/themeApi';
import toast from 'react-hot-toast';
import LazySideDrawer from '../components/LazySideDrawer';
import { useCart } from '../context/CartContext';
import { useLogo } from '../context/LogoContext';
import TopBar from '../components/TopBar';
import ThemeFooter from '../components/ThemeFooter';
import EtsyShopRatingLine from '../components/EtsyShopRatingLine';
import ProductDescription from '../components/ProductDescription';
import { useStoreSettings } from '../hooks/useStoreSettings';
import {
  productPath,
  productPathSlug,
  categoryPath,
  setPageSeo,
  injectJsonLd,
  removeJsonLd,
  absoluteUrl,
  SITE_NAME,
} from '../utils/seo';
import { buildProductJsonLd } from '../utils/productSchema';
import {
  getReturnConfig,
  getShippingConfig,
  returnPolicySummary,
  shippingPolicySummary,
} from '../utils/storePolicy';
import { buildMetaDescription, productImageAlt } from '../utils/textSeo';
import { faqsForCategory } from '../content/faqs';
const FaqSection = lazy(() => import('../components/FaqSection'));
import {
  galleryHeroSrc,
  gallerySrcSet,
  isMobileGalleryViewport,
  cardImage,
  cardSrcSet,
  ogShareImage,
  PRODUCT_GALLERY_SIZES,
  PRODUCT_GALLERY_MOBILE_WIDTH,
  PRODUCT_GALLERY_SRC_WIDTH,
} from '../utils/cloudinary';
import { useCardAddToCart } from '../hooks/useCardAddToCart';
import { productHasSale, productDiscountPercent, toMoney } from '../utils/cartHelpers';
import { isProductOutOfStock } from '../utils/cartRevalidate';
import { trackViewContent } from '../utils/metaPixel';
import { gaViewItem } from '../utils/ga4';
import '../assets/css/ThemeProductDetail.css';
import '../assets/css/ThemeHome.css';

const FRESH_PRICE_WAIT_MS = 3000;
const PRICE_CONFIRM_ERROR = "We couldn't confirm the current price. Please try again.";

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function productSaleOrListPrice(product) {
  return product?.discount_price || product?.price;
}

const ThemeProductDetail = () => {
  useClearLcpPageShell();
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToCart } = useCart();
  const { handleAddToCart: handleCardAddToCart } = useCardAddToCart();
  const [product, setProduct] = useState(() => readInitialProduct(slug));
  const [loading, setLoading] = useState(() => !readInitialProduct(slug));
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [galleryReady, setGalleryReady] = useState(false);
  useClearLcpProductShell(galleryReady);
  const [selectedSize, setSelectedSize] = useState('');
  const [sizes, setSizes] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: '', comment: '', review_images: [] });
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
  const [shipOpen, setShipOpen] = useState(false);
  const [formRating, setFormRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [priceConfirmError, setPriceConfirmError] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);
  const galleryImgRef = useRef(null);
  const freshProductRef = useRef(null);
  const refreshPromiseRef = useRef(null);
  const refreshStatusRef = useRef('idle');
  const { settings } = useStoreSettings();
  const returnDays = getReturnConfig(settings).days;
  const shippingCfg = getShippingConfig(settings);
  const shipSummary = shippingPolicySummary(settings);
  const returnSummary = returnPolicySummary(settings);
  const brandLabel = String(product?.brand || '').trim() || SITE_NAME;
  const trustShipLabel =
    shippingCfg.alwaysFree || shippingCfg.schemaRate === 0 ? 'Free US Shipping' : 'US Shipping';

  const themeColor = "#001d3d"; // Navy Blue

  const reviewAvg =
    reviews.length > 0
      ? reviews.reduce((a, b) => a + Number(b.rating || 0), 0) / reviews.length
      : 0;

  useEffect(() => {
    const node = galleryImgRef.current;
    if (node?.complete && node.naturalWidth > 0) setGalleryReady(true);
  }, [product, selectedImage, loading]);

  useEffect(() => {
    const seeded = readInitialProduct(slug);
    freshProductRef.current = null;
    refreshPromiseRef.current = null;
    refreshStatusRef.current = 'idle';
    setPriceConfirmError('');
    if (seeded) {
      setProduct(seeded);
      setLoading(false);
      setSelectedImage(0);
    } else {
      setProduct(null);
      setLoading(true);
    }
    fetchProduct({ background: Boolean(seeded) }).catch(() => {});
    const sizeTimer = window.setTimeout(() => {
      fetchSizes();
    }, 1800);
    // slug change must re-seed or refetch; fetchProduct closes over the latest slug
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => window.clearTimeout(sizeTimer);
  }, [slug]);

  useEffect(() => {
    if (searchParams.get('review') !== '1' || loading || !product) return;
    const el = document.getElementById('write-review');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [searchParams, loading, product]);

  useEffect(() => {
    let cancelled = false;
    const loadRelated = async () => {
      if (!product?.id) {
        setRelatedProducts([]);
        return;
      }
      const categoryKey = product.category_id || product.category_relation?.id || product.category;
      if (!categoryKey) {
        setRelatedProducts([]);
        return;
      }
      try {
        const data = await themeApi.getProductsByCategory(categoryKey, {
          page: 1,
          limit: 8,
          sort_by: 'created_at',
        });
        const list = (data.products || data || []).filter((p) => p.id !== product.id).slice(0, 4);
        if (!cancelled) setRelatedProducts(list);
      } catch {
        if (!cancelled) setRelatedProducts([]);
      }
    };
    let idleId = 0;
    let timeoutId = 0;
    const start = () => {
      if (!cancelled) loadRelated();
    };
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(start, { timeout: 2500 });
    } else {
      timeoutId = window.setTimeout(start, 1200);
    }
    return () => {
      cancelled = true;
      if (idleId && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [product?.id, product?.category_id, product?.category]);

  const fetchSizes = async () => {
    try {
      const sizesData = await themeApi.getSizes();
      setSizes(sizesData);
    } catch (error) {
      setSizes([]);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const loadReviews = async () => {
      if (!product?.id) {
        setReviews([]);
        setReviewsLoading(false);
        return;
      }
      setReviewsLoading(true);
      try {
        const reviewsData = await themeApi.getProductReviews(product.id);
        if (!cancelled) setReviews(reviewsData?.reviews || []);
      } catch {
        if (!cancelled) setReviews([]);
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    };
    const reviewTimer = window.setTimeout(loadReviews, 1800);
    return () => {
      cancelled = true;
      window.clearTimeout(reviewTimer);
    };
  }, [product?.id]);

  const fetchProduct = ({ background = false } = {}) => {
    if (!background) setLoading(true);
    refreshStatusRef.current = 'pending';
    const request = themeApi
      .getProductById(slug)
      .then((productData) => {
        if (!productData || productData.error) {
          const err = new Error('Product not found');
          err.notFound = true;
          throw err;
        }
        freshProductRef.current = productData;
        refreshStatusRef.current = 'ok';
        setProduct(productData);

        // Canonicalize barcode/id URLs to the SEO name slug
        const canonicalSlug = productPathSlug(productData);
        if (canonicalSlug && slug !== canonicalSlug) {
          navigate(`${productPath(productData)}${window.location.search || ''}`, { replace: true });
        }
        return productData;
      })
      .catch((error) => {
        refreshStatusRef.current = 'failed';
        if (!background) {
          toast.error('Failed to load product');
          navigate('/404', { replace: true });
        }
        throw error;
      })
      .finally(() => {
        if (!background) setLoading(false);
      });
    refreshPromiseRef.current = request;
    return request;
  };

  useEffect(() => {
    if (!product) return;
    try {
      trackViewContent(product);
      gaViewItem(product);
    } catch {
      /* analytics optional */
    }

    const description = buildMetaDescription(
      product.description || `${product.name} from ${SITE_NAME}. Motorcycle & biker gear for US riders.`,
      { settings }
    );

    const path = productPath(product);
    const image = ogShareImage((product.images && product.images[0]) || product.image_url);

    setPageSeo({
      title: product.name,
      description,
      path,
      image,
      type: 'product',
      titleMaxLen: 60,
    });

    const categoryName =
      product.category_relation?.name || product.category || 'Motorcycle Gear';
    const catRel = product.category_relation || (product.category ? { name: product.category } : null);
    const catHref = catRel ? categoryPath(catRel) : '/all-products';
    const productSchema = buildProductJsonLd({
      product,
      settings,
      reviews,
      reviewAvg,
    });

    const catFaqs = faqsForCategory(catRel || { name: categoryName }, settings);
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: catFaqs.slice(0, 5).map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    };

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: categoryName, item: absoluteUrl(catHref) },
        { '@type': 'ListItem', position: 3, name: product.name, item: absoluteUrl(path) },
      ],
    };

    injectJsonLd('seo-product-jsonld', productSchema);
    injectJsonLd('seo-faq-jsonld', faqSchema);
    injectJsonLd('seo-breadcrumb-jsonld', breadcrumbSchema);

    return () => {
      removeJsonLd('seo-product-jsonld');
      removeJsonLd('seo-faq-jsonld');
      removeJsonLd('seo-breadcrumb-jsonld');
    };
  }, [product, reviews, reviewAvg, returnDays, settings]);

  const productSizes = Array.isArray(product?.sizes) ? product.sizes : [];
  const requiresSize = productSizes.length > 0;

  const resolveFreshProductForCart = async () => {
    if (freshProductRef.current && refreshStatusRef.current === 'ok') {
      return freshProductRef.current;
    }

    if (refreshPromiseRef.current && refreshStatusRef.current === 'pending') {
      try {
        return await withTimeout(refreshPromiseRef.current, FRESH_PRICE_WAIT_MS);
      } catch {
        if (freshProductRef.current && refreshStatusRef.current === 'ok') {
          return freshProductRef.current;
        }
        // Still waiting after 3s: do not start another long request.
        if (refreshStatusRef.current === 'pending') return null;
      }
    }

    if (refreshStatusRef.current === 'failed' || !freshProductRef.current) {
      try {
        return await withTimeout(fetchProduct({ background: true }), FRESH_PRICE_WAIT_MS);
      } catch {
        return null;
      }
    }

    return freshProductRef.current;
  };

  const handleAddToCart = async () => {
    if (requiresSize && !selectedSize) {
      toast.error('Please select a size');
      return;
    }
    setPriceConfirmError('');
    setAddingToCart(true);
    try {
      const fresh = await resolveFreshProductForCart();
      if (!fresh) {
        setPriceConfirmError(PRICE_CONFIRM_ERROR);
        return;
      }

      const freshSizes = Array.isArray(fresh.sizes) ? fresh.sizes : [];
      if (freshSizes.length > 0 && !selectedSize) {
        toast.error('Please select a size');
        return;
      }

      const displayedPrice = productSaleOrListPrice(product);
      const freshPrice = productSaleOrListPrice(fresh);
      if (
        String(displayedPrice) !== String(freshPrice) ||
        Number(fresh.stock_quantity) !== Number(product.stock_quantity)
      ) {
        setProduct(fresh);
      }

      if (isProductOutOfStock(fresh, selectedSize)) {
        setProduct(fresh);
        return;
      }

      addToCart({
        ...fresh,
        selectedSize,
        selected_size: selectedSize || null,
        price: freshPrice,
      }, quantity);
      toast.success(`${fresh.name}${selectedSize ? ` (${selectedSize})` : ''} added to cart!`);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = () => {
    if (requiresSize && !selectedSize) {
      toast.error('Please select a size');
      return;
    }
    if (isProductOutOfStock(product, selectedSize)) {
      return;
    }
    addToCart({ 
      ...product, 
      selectedSize,
      selected_size: selectedSize || null,
      price: product.discount_price || product.price 
    }, quantity);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const name = formData.get('name');
    const email = formData.get('email');
    const comment = formData.get('comment');
    const ratingValue = formRating;

    if (!name || !email || !comment) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (!ratingValue || ratingValue < 1 || ratingValue > 5) {
      toast.error('Please select a star rating');
      return;
    }

    try {
      await themeApi.createReview({
        customer_name: name.trim(),
        email: String(email).trim(),
        rating: ratingValue,
        comment: comment.trim(),
        product_id: product?.id || null,
      });
      toast.success('Thank you — your review was submitted!');
      e.target.reset();
      setFormRating(0);
      setHoverRating(0);

      if (product?.id) {
        const reviewsData = await themeApi.getProductReviews(product.id);
        setReviews(reviewsData?.reviews || []);
      }
    } catch (error) {
      toast.error('Failed to submit review: ' + (error.response?.data?.error || error.message));
    }
  };

  const formatReviewDate = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) return (
    <div className="loader-container d-flex justify-content-center align-items-center vh-100">
      <div className="spinner-border text-primary" role="status"></div>
    </div>
  );

  if (!product) return null;

  const stockQty = Number(product.stock_quantity);
  const isAvailable = Number.isFinite(stockQty)
    ? stockQty > 0
    : (product.stock !== undefined ? Number(product.stock) > 0 : true);
  const purchaseBlocked = isProductOutOfStock(product, selectedSize);
  const categoryName =
    product.category_relation?.name || product.category || 'Motorcycle Gear';
  const skuValue = product.sku || product.barcode || `SKU-${product.id}`;

  return (
    <div className="detail-page-wrapper">
      <header className="modern-header"><TopBar onMenuToggle={() => setSideDrawerOpen(true)} /></header>
      <LazySideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />

      <div className="container py-5">
        <nav aria-label="Breadcrumb" className="mb-3" style={{ fontSize: '0.9rem', opacity: 0.9 }}>
          <Link to="/" className="text-decoration-none" style={{ color: 'var(--brand-primary)' }}>
            Home
          </Link>
          {' › '}
          {product.category_relation || product.category ? (
            <>
              <Link
                to={categoryPath(product.category_relation || { name: product.category })}
                className="text-decoration-none"
                style={{ color: 'var(--brand-primary)' }}
              >
                {categoryName}
              </Link>
              {' › '}
            </>
          ) : null}
          <span>{product.name}</span>
        </nav>
        <div className="row g-5">
          {/* Images Section */}
          <div className="col-lg-6">
            <div className="image-main-card">
              <div className="main-view-img">
                <img
                  src={galleryHeroSrc(product.images?.[selectedImage] || product.image_url) || '/placeholder.png'}
                  srcSet={isMobileGalleryViewport() ? undefined : gallerySrcSet(product.images?.[selectedImage] || product.image_url)}
                  sizes={isMobileGalleryViewport() ? undefined : PRODUCT_GALLERY_SIZES}
                  width={isMobileGalleryViewport() ? PRODUCT_GALLERY_MOBILE_WIDTH : PRODUCT_GALLERY_SRC_WIDTH}
                  height={isMobileGalleryViewport() ? PRODUCT_GALLERY_MOBILE_WIDTH : PRODUCT_GALLERY_SRC_WIDTH}
                  alt={productImageAlt(product.name, 0)}
                  className="img-fluid"
                  fetchPriority="high"
                  loading="eager"
                  decoding="async"
                  ref={galleryImgRef}
                  onLoad={() => setGalleryReady(true)}
                />
              </div>
              <div className="thumb-row mt-3 d-flex gap-2" role="list">
                {(product.images && product.images.length > 0 ? product.images : [product.image_url]).map((img, i) => (
                  <img
                    key={i}
                    src={cardImage(img) || img}
                    width={58}
                    height={58}
                    alt={productImageAlt(product.name, i)}
                    className={`thumb-img ${selectedImage === i ? 'active' : ''}`}
                    loading="lazy"
                    decoding="async"
                    onClick={() => setSelectedImage(i)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="col-lg-6">
            <div className="product-content-box">
              <span className="category-badge">{categoryName}</span>
              <h1 className="product-main-title">{product.name}</h1>
              
              {reviews.length > 0 && (
                <div className="d-flex align-items-center gap-2 mb-3">
                  <div className="star-rating-box">
                    {[...Array(5)].map((_, s) => {
                      const avg = reviews.reduce((a, b) => a + b.rating, 0) / reviews.length;
                      return (
                        <FaStar
                          key={s}
                          className="me-1"
                          color={s < Math.round(avg) ? '#ffc300' : '#e0e0e0'}
                        />
                      );
                    })}
                    <span className="ms-2">
                      {(reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(1)}
                    </span>
                  </div>
                  <span className="text-muted">
                    ({reviews.length} review{reviews.length === 1 ? '' : 's'})
                  </span>
                </div>
              )}

              <div className="price-display mb-3">
                {(() => {
                  const regular = Number(product.price);
                  const sale = Number(product.discount_price);
                  const hasSale = Number.isFinite(sale) && Number.isFinite(regular) && sale > 0 && sale < regular;
                  if (hasSale) {
                    const pct = Math.round(((regular - sale) / regular) * 100);
                    return (
                      <>
                        <span className="original-price-tag">${regular.toFixed(2)}</span>
                        <span className="price-tag">${sale.toFixed(2)}</span>
                        <span className="discount-badge">-{pct}%</span>
                      </>
                    );
                  }
                  return (
                    <span className="price-tag">
                      ${Number.isFinite(regular) ? regular.toFixed(2) : product.price}
                    </span>
                  );
                })()}
              </div>

              <p
                className={`fw-semibold mb-3 ${purchaseBlocked ? 'text-danger' : 'text-success'}`}
                data-stock={purchaseBlocked ? 'out-of-stock' : 'in-stock'}
              >
                {purchaseBlocked ? 'Currently out of stock' : 'In Stock — Ready to Ship'}
              </p>

              {/* GEO / AEO: structured specs table for crawlers + answer engines */}
              <section className="spec-card mb-4" aria-labelledby="product-specs-heading">
                <h2 id="product-specs-heading" className="h5 text-navy fw-bold">
                  Product Overview &amp; Specifications
                </h2>
                
                {product.description ? (
                  <ProductDescription text={product.description} className="description-text" />
                ) : null}
                <table className="table table-bordered text-start small mb-3 spec-table mt-3">
                  <tbody>
                    <tr>
                      <th scope="row" className="spec-label w-35">Brand</th>
                      <td className="spec-value">{brandLabel}</td>
                    </tr>
                    <tr>
                      <th scope="row" className="spec-label">Category</th>
                      <td className="spec-value">{categoryName}</td>
                    </tr>
                    <tr>
                      <th scope="row" className="spec-label">Availability</th>
                      <td className="spec-value">
                        {isAvailable ? 'In Stock — Ready to Ship' : 'Out of Stock'}
                      </td>
                    </tr>
                    {/* SKU/barcode stay private — not shown on the public product page */}
                  </tbody>
                </table>
              </section>

              {requiresSize && (
                <div className="size-selector-wrap mb-4">
                  <label className="form-label fw-bold text-white mb-2 d-block">
                    Size <span className="text-danger">*</span>{' '}
                    <Link to="/size-guide" className="fw-normal ms-2" style={{ color: 'var(--brand-primary)', fontSize: '0.9rem' }}>
                      Size Guide
                    </Link>
                  </label>
                  <select
                    className="form-select size-select-etsy"
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                  >
                    <option value="">Select an option</option>
                    {productSizes.map((s, i) => {
                      const label = typeof s === 'string' ? s : s.size;
                      const qty = typeof s === 'object' ? Number(s.quantity) : null;
                      const out = Number.isFinite(qty) && qty <= 0;
                      return (
                        <option key={`${label}-${i}`} value={label} disabled={out}>
                          {label}{out ? ' — Sold out' : ''}
                        </option>
                      );
                    })}
                  </select>
                  <div className="size-chip-row mt-2">
                    {productSizes.map((s, i) => {
                      const label = typeof s === 'string' ? s : s.size;
                      const qty = typeof s === 'object' ? Number(s.quantity) : null;
                      const out = Number.isFinite(qty) && qty <= 0;
                      return (
                        <button
                          key={`chip-${label}-${i}`}
                          type="button"
                          className={`btn size-btn ${selectedSize === label ? 'active' : ''}`}
                          disabled={out}
                          onClick={() => setSelectedSize(label)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="action-row mb-3">
                <div className="qty-input">
                  <button type="button" onClick={() => setQuantity(q => Math.max(1, q-1))}>-</button>
                  <input type="number" value={quantity} readOnly aria-label="Quantity" />
                  <button type="button" onClick={() => setQuantity(q => q+1)}>+</button>
                </div>
                <div className="action-buttons">
                  <button className="btn btn-add-cart" onClick={handleAddToCart} disabled={addingToCart || purchaseBlocked}>
                    <ShoppingCart className="me-2" size={20} /> ADD TO CART
                  </button>
                  <button className="btn btn-buy-now" onClick={handleBuyNow} disabled={purchaseBlocked}>
                    Buy Now
                  </button>
                </div>
              </div>
              <EtsyShopRatingLine />
              {priceConfirmError ? (
                <p className="text-danger fw-semibold mb-3" role="alert">
                  {priceConfirmError}
                </p>
              ) : null}

              <p className="pdp-buybox-summary mb-3">
                {shipSummary} {returnSummary}{' '}
                <Link to="/shipping-policy">Shipping Policy</Link>
                {' · '}
                <Link to="/return-policy">Return &amp; Exchange Policy</Link>
              </p>

              <div className="pdp-trust-row mb-4">
                <span><FaTruck /> {trustShipLabel}</span>
                <span><FaUndo /> {returnDays}-Day Returns</span>
                <span><FaLock /> Secure Checkout</span>
              </div>

              <div className="pdp-accordion mb-5">
                <button
                  type="button"
                  className="pdp-accordion-toggle"
                  aria-expanded={shipOpen}
                  onClick={() => setShipOpen((v) => !v)}
                >
                  Shipping &amp; Returns details
                </button>
                {shipOpen && (
                  <div className="pdp-accordion-body">
                    <p>
                      {shipSummary} Full carrier notes are in our{' '}
                      <Link to="/shipping-policy">Shipping Policy</Link>. {returnSummary} See the{' '}
                      <Link to="/return-policy">Return &amp; Exchange Policy</Link> or{' '}
                      <Link to="/contact">Contact</Link> us for help. Do not ship items back until you
                      receive return instructions.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="row">
          <div className="col-12">
            <div className="review-section-card">
              <div className="review-section-header text-center mb-4">
                <h3 className="section-heading mb-3">Customer Reviews</h3>
                {reviews.length > 0 ? (
                  <div className="review-summary-bar">
                    <div className="review-summary-score">
                      <span className="review-summary-number">{reviewAvg.toFixed(1)}</span>
                      <div className="stars-wrapper review-summary-stars">
                        {[...Array(5)].map((_, s) => (
                          <FaStar key={s} size={16} color={s < Math.round(reviewAvg) ? '#fbbf24' : '#334155'} />
                        ))}
                      </div>
                      <span className="review-summary-count">
                        Based on {reviews.length} review{reviews.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="review-summary-empty">No reviews yet — be the first to share your experience.</p>
                )}
              </div>

              <div className="row g-4 align-items-start">
                <div className="col-lg-4">
                  <div className="write-review-card" id="write-review">
                    <h5>Write a review</h5>
                    <p className="write-review-hint">Verified buyers only. Use the email from your paid order. Honest feedback helps other riders choose with confidence.</p>
                    <form onSubmit={handleReviewSubmit} className="review-form" data-clarity-mask="True">
                      <label className="review-label">Your name</label>
                      <input
                        type="text"
                        name="name"
                        className="form-control review-input"
                        placeholder="How should we credit you?"
                        required
                      />

                      <label className="review-label">Order email</label>
                      <input
                        type="email"
                        name="email"
                        className="form-control review-input"
                        placeholder="Email used at checkout"
                        autoComplete="email"
                        required
                      />

                      <label className="review-label">Your rating</label>
                      <div className="review-star-picker" role="group" aria-label="Rating">
                        {[1, 2, 3, 4, 5].map((n) => {
                          const active = (hoverRating || formRating) >= n;
                          return (
                            <button
                              key={n}
                              type="button"
                              className={`review-star-btn ${active ? 'active' : ''}`}
                              aria-label={`${n} star${n > 1 ? 's' : ''}`}
                              onMouseEnter={() => setHoverRating(n)}
                              onMouseLeave={() => setHoverRating(0)}
                              onClick={() => setFormRating(n)}
                            >
                              <FaStar size={22} />
                            </button>
                          );
                        })}
                      </div>

                      <label className="review-label">Your review</label>
                      <textarea
                        name="comment"
                        className="form-control review-input"
                        placeholder="Fit, quality, shipping — what stood out?"
                        rows="4"
                        required
                      />
                      <button type="submit" className="btn btn-submit-review w-100">
                        Submit review
                      </button>
                    </form>
                  </div>
                </div>

                <div className="col-lg-8">
                  {reviewsLoading ? (
                    <div className="empty-reviews text-center">
                      <p className="mb-0">Loading reviews…</p>
                    </div>
                  ) : reviews.length === 0 ? (
                    <div className="empty-reviews text-center">
                      <FaStar size={28} className="empty-reviews-icon mb-3" />
                      <p className="mb-0">Reviews from real customers will show up here.</p>
                    </div>
                  ) : (
                    <div className="reviews-scroll-area">
                      {reviews.map((r) => (
                        <article key={r.id || `${r.customer_name}-${r.created_at}`} className="review-card-modern">
                          <div className="review-card-top">
                            <div className="d-flex align-items-center gap-3">
                              <div className="user-avatar-circle" aria-hidden="true">
                                {(r.customer_name || '?').charAt(0).toUpperCase()}
                              </div>
                              <div className="review-card-meta">
                                <div className="review-card-name-row">
                                  <h6 className="review-card-name mb-0">{r.customer_name}</h6>
                                  {r.is_verified ? (
                                    <span className="verified-badge-text">
                                      <FaCheckCircle size={11} /> Verified
                                    </span>
                                  ) : null}
                                </div>
                                <time className="review-card-date" dateTime={r.created_at || undefined}>
                                  {formatReviewDate(r.created_at) || 'Recent'}
                                </time>
                              </div>
                            </div>
                            <div className="stars-wrapper" aria-label={`${r.rating} out of 5 stars`}>
                              {[...Array(5)].map((_, s) => (
                                <FaStar key={s} size={14} color={s < r.rating ? '#fbbf24' : '#334155'} />
                              ))}
                            </div>
                          </div>
                          <p className="review-card-body mb-0">{r.comment}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section className="related-products-section mt-5 mb-4" aria-labelledby="related-products-heading">
            <div className="related-products-header">
              <div>
                <h3 id="related-products-heading" className="section-heading text-start mb-1">
                  More from {categoryName}
                </h3>
                <p className="related-products-sub">Same category — pick another piece of gear</p>
              </div>
              {(product.category_relation || product.category_id) && (
                <Link
                  to={categoryPath(product.category_relation || { id: product.category_id, name: categoryName })}
                  className="related-products-link"
                >
                  View all <FaArrowRight size={12} />
                </Link>
              )}
            </div>

            <div className="product-grid-modern related-products-grid">
              {relatedProducts.map((related) => (
                <div key={related.id} className="item-card">
                  <div className="item-thumb" onClick={() => navigate(productPath(related))}>
                    <img
                      src={
                        cardImage(related.images?.[0] || related.image_url) ||
                        related.images?.[0] ||
                        related.image_url ||
                        '/placeholder.png'
                      }
                      srcSet={cardSrcSet(related.images?.[0] || related.image_url)}
                      sizes="(max-width: 768px) 45vw, 22vw"
                      width={400}
                      height={400}
                      loading="lazy"
                      decoding="async"
                      alt={related.name}
                    />
                    {productHasSale(related) && (
                      <div className="discount-badge-image">
                        -{productDiscountPercent(related)}%
                      </div>
                    )}
                    {related.reviewCount > 0 ? (
                      <div className="rating-badge-image">
                        <FaStar className="rating-badge-star" />
                        <span className="rating-badge-score">{related.averageRating}</span>
                        <span className="rating-badge-count">({related.reviewCount})</span>
                      </div>
                    ) : null}
                    <div className="item-overlay">
                      <button
                        type="button"
                        className="circle-btn"
                        onClick={(e) => handleCardAddToCart(related, e)}
                      >
                        <FaShoppingCart />
                      </button>
                      <button
                        type="button"
                        className="circle-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(productPath(related));
                        }}
                      >
                        <FaSearch />
                      </button>
                    </div>
                  </div>
                  <div className="item-details">
                    <h3 className="item-name">{related.name}</h3>
                    <div className="item-pricing">
                      {productHasSale(related) ? (
                        <>
                          <span className="price-original">${toMoney(related.price).toFixed(2)}</span>
                          <span className="price-now">${toMoney(related.discount_price).toFixed(2)}</span>
                        </>
                      ) : (
                        <span className="price-now">${toMoney(related.price).toFixed(2)}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="card-buy-btn"
                      onClick={(e) => handleCardAddToCart(related, e)}
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      {product && (
        <Suspense fallback={null}>
          <FaqSection
            faqs={faqsForCategory(
              product.category_relation || { name: product.category || 'Motorcycle Gear' },
              settings
            )}
            title="Product FAQ"
            withSchema={false}
          />
        </Suspense>
      )}
      <ThemeFooter />
    </div>
  );
};

export default ThemeProductDetail;