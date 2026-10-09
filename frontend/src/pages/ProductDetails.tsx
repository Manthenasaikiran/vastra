import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import API, { addToWishlist } from "../api";

// =====================================================
// PRODUCT TYPE
// =====================================================

interface ProductVariant {
  id: number;
  sku: string;
  size?: string | null;
  color?: string | null;
  colorCode?: string | null;
  pricePaise: number;
  compareAtPricePaise?: number | null;
  isActive: boolean;
  inventory?: { quantity: number; reservedQty: number } | null;
}

interface ProductImage {
  id?: number;
  url: string;
  altText?: string | null;
  sortOrder?: number;
  isPrimary?: boolean;
}

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  pricePaise?: number;
  brand?: string;
  stock?: number;
  imageUrl?: string;
  category?: { id: number; name: string; slug: string } | string | null;
  gender?: string;
  size?: string;
  color?: string;
  discount?: number;
  originalPrice?: number;
  images?: Array<ProductImage | string>;
  variants?: ProductVariant[];
}

// =====================================================
// PRODUCT DETAILS
// =====================================================

const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // ===================================================
  // STATE
  // ===================================================

  const [product, setProduct] =
    useState<Product | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [quantity, setQuantity] =
    useState(1);

  const [selectedSize, setSelectedSize] =
    useState("");

  const [selectedColor, setSelectedColor] =
    useState("");

  const [activeImage, setActiveImage] =
    useState("");

  const [cartLoading, setCartLoading] =
    useState(false);

  const [wishlistLoading, setWishlistLoading] =
    useState(false);

  const [wishlisted, setWishlisted] =
    useState(false);

  const [selectedVariantId, setSelectedVariantId] =
    useState<number | null>(null);

  // ===================================================
  // LOAD PRODUCT
  // ===================================================

  useEffect(() => {
    if (!id) return;

    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        `/products/${id}`
      );

      const data = response.data;

      const productData =
        data?.product ||
        data?.data ||
        data;

      setProduct(productData);

      // -----------------------------------------------
      // Default active variant
      // -----------------------------------------------
      const activeVariants: ProductVariant[] = Array.isArray(productData?.variants)
        ? productData.variants.filter((variant: ProductVariant) => variant?.isActive !== false)
        : [];
      if (activeVariants.length > 0) {
        const firstVariant = activeVariants[0];
        setSelectedVariantId(Number(firstVariant.id));
        if (firstVariant.size) setSelectedSize(String(firstVariant.size));
        if (firstVariant.color) setSelectedColor(String(firstVariant.color));
      }

      // -----------------------------------------------
      // Default size
      // -----------------------------------------------

      if (productData?.size) {
        const firstSize =
          String(productData.size)
            .split(",")[0]
            .trim();

        setSelectedSize(firstSize);
      }

      // -----------------------------------------------
      // Default color
      // -----------------------------------------------

      if (productData?.color) {
        const firstColor =
          String(productData.color)
            .split(",")[0]
            .trim();

        setSelectedColor(firstColor);
      }

      // -----------------------------------------------
      // Main image
      // -----------------------------------------------

      if (productData?.imageUrl) {
        setActiveImage(
          productData.imageUrl
        );
      } else if (productData?.images?.length) {
        const firstImage = productData.images[0];
        const firstImageUrl = typeof firstImage === "string" ? firstImage : firstImage?.url;
        if (firstImageUrl) setActiveImage(firstImageUrl);
      }
    } catch (err: any) {
      console.error(
        "Product details error:",
        err?.response?.data || err
      );

      setError(
        err?.response?.data?.message ||
          "Unable to load product."
      );
    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // AUTH CHECK
  // ===================================================

  const requireLogin = (
    callback: () => void
  ) => {
    const token =
      localStorage.getItem("token");

    if (!token) {
      navigate("/login", {
        state: {
          from: `/products/${id}`,
        },
      });

      return;
    }

    callback();
  };

  // ===================================================
  // ADD TO CART
  // ===================================================

  const handleAddToCart = () => {
    if (!product) return;

    requireLogin(async () => {
      try {
        setCartLoading(true);

        await API.post("/cart", {
          productId: product.id,
          quantity,
          ...(selectedVariantId ? { variantId: selectedVariantId } : {}),
        });

        alert(
          `${product.name} added to cart.`
        );
      } catch (err: any) {
        console.error(
          "Cart error:",
          err?.response?.data || err
        );

        alert(
          err?.response?.data?.message ||
            "Unable to add product to cart."
        );
      } finally {
        setCartLoading(false);
      }
    });
  };

  // ===================================================
  // BUY NOW
  // ===================================================

  const handleBuyNow = () => {
    if (!product) return;

    requireLogin(async () => {
      try {
        setCartLoading(true);

        await API.post("/cart", {
          productId: product.id,
          quantity,
          ...(selectedVariantId ? { variantId: selectedVariantId } : {}),
        });

        navigate("/checkout");
      } catch (err: any) {
        console.error(
          "Buy now error:",
          err?.response?.data || err
        );

        alert(
          err?.response?.data?.message ||
            "Unable to continue to checkout."
        );
      } finally {
        setCartLoading(false);
      }
    });
  };

  // ===================================================
  // WISHLIST
  // ===================================================

  const handleWishlist = () => {
    if (!product) return;

    requireLogin(async () => {
      try {
        setWishlistLoading(true);

        await addToWishlist(
          product.id
        );

        setWishlisted(true);
      } catch (err: any) {
        console.error(
          "Wishlist error:",
          err?.response?.data || err
        );

        alert(
          err?.response?.data?.message ||
            "Unable to add to wishlist."
        );
      } finally {
        setWishlistLoading(false);
      }
    });
  };

  // ===================================================
  // QUANTITY
  // ===================================================

  const increaseQuantity = () => {
    if (!product) return;

    const stock = availableVariantStock;

    if (quantity < stock) {
      setQuantity(
        (previous) => previous + 1
      );
    }
  };

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity(
        (previous) => previous - 1
      );
    }
  };

  // ===================================================
  // IMAGES
  // ===================================================

  const productImages = useMemo(() => {
    if (!product) return [];

    const images: string[] = [];

    if (product.imageUrl) {
      images.push(product.imageUrl);
    }

    if (Array.isArray(product.images)) {
      product.images.forEach((image) => {
        const url = typeof image === "string" ? image : image?.url;
        if (url && !images.includes(url)) images.push(url);
      });
    }

    return images;
  }, [product]);

  // ===================================================
  // VARIANTS
  // ===================================================

  const variants = useMemo<ProductVariant[]>(() => {
    if (!product?.variants) return [];
    return product.variants.filter((variant) => variant && variant.isActive !== false);
  }, [product]);

  const selectedVariant = useMemo(() => {
    if (!variants.length) return null;
    return variants.find((variant) => Number(variant.id) === Number(selectedVariantId)) || null;
  }, [variants, selectedVariantId]);

  const availableVariantStock = selectedVariant?.inventory
    ? Math.max(0, Number(selectedVariant.inventory.quantity) - Number(selectedVariant.inventory.reservedQty))
    : selectedVariant
      ? 0
      : Number(product?.stock ?? 0);

  // ===================================================
  // SIZES
  // ===================================================

  const sizes = useMemo(() => {
    if (variants.length) {
      return Array.from(new Set(variants.map((variant) => variant.size).filter(Boolean).map(String)));
    }
    if (!product?.size) {
      return ["S", "M", "L", "XL"];
    }
    return String(product.size).split(",").map((size) => size.trim()).filter(Boolean);
  }, [product, variants]);
  // ===================================================
  // COLORS
  // ===================================================

  const colors = useMemo(() => {
    if (variants.length) {
      return Array.from(new Set(variants.map((variant) => variant.color).filter(Boolean).map(String)));
    }
    if (!product?.color) return [];
    return String(product.color).split(",").map((color) => color.trim()).filter(Boolean);
  }, [product, variants]);

  // ===================================================
  // PRICE
  // ===================================================

  const currentUnitPrice = selectedVariant
    ? Number(selectedVariant.pricePaise) / 100
    : Number(product?.pricePaise ?? product?.price ?? 0);

  const originalPrice = selectedVariant?.compareAtPricePaise
    ? Number(selectedVariant.compareAtPricePaise) / 100
    : product?.originalPrice ||
      (product?.discount
        ? Math.round((product?.price ?? 0) / (1 - (product?.discount ?? 0) / 100))
        : undefined);

  const totalPrice = currentUnitPrice * quantity;

  const formatPrice = (
    price: number
  ) => {
    return new Intl.NumberFormat(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }
    ).format(price);
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <Layout>
        <div style={styles.loading}>
          <div style={styles.spinner} />

          <h2>
            Loading product...
          </h2>

          <p>
            Preparing your Vastra
            shopping experience.
          </p>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // ERROR
  // ===================================================

  if (error || !product) {
    return (
      <Layout>
        <div style={styles.errorPage}>
          <div style={styles.errorIcon}>
            ⚠️
          </div>

          <h2>
            Product unavailable
          </h2>

          <p>
            {error ||
              "This product could not be found."}
          </p>

          <button
            onClick={() =>
              navigate("/products")
            }
            style={styles.primaryButton}
          >
            ← Back to Products
          </button>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // OUT OF STOCK
  // ===================================================

  const outOfStock = availableVariantStock <= 0;

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <Layout>
      <div style={styles.page}>

        {/* =================================================
            BREADCRUMB
        ================================================= */}

        <div style={styles.breadcrumb}>
          <button
            onClick={() =>
              navigate("/products")
            }
            style={styles.breadcrumbButton}
          >
            Products
          </button>

          <span>›</span>

          <span>
            {typeof product.category === "string"
              ? product.category
              : product.category?.name || "Collection"}
          </span>

          <span>›</span>

          <strong>
            {product.name}
          </strong>
        </div>

        {/* =================================================
            PRODUCT
        ================================================= */}

        <section style={styles.productSection}>

          {/* =================================================
              IMAGE AREA
          ================================================= */}

          <div style={styles.gallery}>

            {/* THUMBNAILS */}

            {productImages.length > 1 && (
              <div style={styles.thumbnails}>

                {productImages.map(
                  (image, index) => (
                    <button
                      key={image}
                      onClick={() =>
                        setActiveImage(image)
                      }
                      style={{
                        ...styles.thumbnail,
                        ...(activeImage === image
                          ? styles.thumbnailActive
                          : {}),
                      }}
                    >
                      <img
                        src={image}
                        alt={`${product.name} ${
                          index + 1
                        }`}
                        style={
                          styles.thumbnailImage
                        }
                      />
                    </button>
                  )
                )}

              </div>
            )}

            {/* MAIN IMAGE */}

            <div style={styles.mainImageBox}>

              {product.discount && (
                <span
                  style={styles.discountBadge}
                >
                  -{product.discount}% OFF
                </span>
              )}

              <button
                onClick={handleWishlist}
                disabled={
                  wishlistLoading
                }
                style={{
                  ...styles.largeWishlist,
                  ...(wishlisted
                    ? styles.wishlisted
                    : {}),
                }}
              >
                {wishlistLoading
                  ? "..."
                  : wishlisted
                  ? "♥"
                  : "♡"}
              </button>

              {activeImage ? (
                <img
                  src={activeImage}
                  alt={product.name}
                  style={styles.mainImage}
                />
              ) : (
                <div
                  style={
                    styles.imagePlaceholder
                  }
                >
                  👕
                </div>
              )}

            </div>
          </div>

          {/* =================================================
              PRODUCT INFORMATION
          ================================================= */}

          <div style={styles.info}>

            {/* BRAND */}

            {product.brand && (
              <div style={styles.brand}>
                {product.brand}
              </div>
            )}

            {/* NAME */}

            <h1 style={styles.productName}>
              {product.name}
            </h1>

            {/* RATING */}

            <div style={styles.ratingRow}>

              <span style={styles.stars}>
                ★★★★★
              </span>

              <span>
                4.8
              </span>

              <span style={styles.reviewText}>
                128 reviews
              </span>

            </div>

            {/* PRICE */}

            <div style={styles.priceBlock}>

              <strong style={styles.price}>
                {formatPrice(
                  product.price
                )}
              </strong>

              {originalPrice && (
                <span
                  style={
                    styles.originalPrice
                  }
                >
                  {formatPrice(
                    originalPrice
                  )}
                </span>
              )}

              {product.discount && (
                <span
                  style={styles.saveBadge}
                >
                  Save{" "}
                  {product.discount}%
                </span>
              )}

            </div>

            <p style={styles.taxText}>
              Inclusive of all taxes
            </p>

            {/* DIVIDER */}

            <div style={styles.divider} />

            {/* DESCRIPTION */}

            <div>
              <h3
                style={styles.sectionTitle}
              >
                Product Details
              </h3>

              <p
                style={
                  styles.description
                }
              >
                {product.description ||
                  "Designed with comfort, quality and modern style in mind. A versatile addition to your wardrobe."}
              </p>
            </div>

            {/* SIZE */}

            {sizes.length > 0 && (
              <div style={styles.optionSection}>

                <div
                  style={
                    styles.optionHeader
                  }
                >
                  <h3
                    style={
                      styles.sectionTitle
                    }
                  >
                    Select Size
                  </h3>

                  <button
                    style={
                      styles.sizeGuide
                    }
                  >
                    Size Guide
                  </button>
                </div>

                <div style={styles.options}>

                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => {
                        setSelectedSize(size);
                        if (variants.length) {
                          const match = variants.find((variant) =>
                            String(variant.size || "") === size &&
                            (!selectedColor || !variant.color || String(variant.color) === selectedColor)
                          ) || variants.find((variant) => String(variant.size || "") === size);
                          if (match) {
                            setSelectedVariantId(Number(match.id));
                            if (match.color) setSelectedColor(String(match.color));
                          }
                        }
                      }}
                      style={{
                        ...styles.sizeButton,
                        ...(selectedSize ===
                        size
                          ? styles.sizeButtonActive
                          : {}),
                      }}
                    >
                      {size}
                    </button>
                  ))}

                </div>
              </div>
            )}

            {/* COLOR */}

            {colors.length > 0 && (
              <div style={styles.optionSection}>

                <h3
                  style={
                    styles.sectionTitle
                  }
                >
                  Color:{" "}
                  <span
                    style={
                      styles.selectedOption
                    }
                  >
                    {selectedColor}
                  </span>
                </h3>

                <div style={styles.colorOptions}>

                  {colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        setSelectedColor(color);
                        if (variants.length) {
                          const match = variants.find((variant) =>
                            String(variant.color || "") === color &&
                            (!selectedSize || !variant.size || String(variant.size) === selectedSize)
                          ) || variants.find((variant) => String(variant.color || "") === color);
                          if (match) {
                            setSelectedVariantId(Number(match.id));
                            if (match.size) setSelectedSize(String(match.size));
                          }
                        }
                      }}
                      style={{
                        ...styles.colorButton,
                        ...(selectedColor ===
                        color
                          ? styles.colorButtonActive
                          : {}),
                      }}
                    >
                      {color}
                    </button>
                  ))}

                </div>
              </div>
            )}

            {selectedVariant && (
              <div style={{ marginTop: 12, marginBottom: 4, fontSize: 12, color: "#6b625a", letterSpacing: "0.04em" }}>
                SKU: <strong>{selectedVariant.sku}</strong>
              </div>
            )}

            {/* STOCK */}

            <div style={styles.stockBox}>

              <span>
                {outOfStock
                  ? "✕ Out of stock"
                  : availableVariantStock <= 5
                  ? `⚡ Only ${availableVariantStock} left`
                  : "✓ In stock"}
              </span>

              {!outOfStock && (
                <span>
                  🚚 Fast delivery
                </span>
              )}

            </div>

            {/* QUANTITY */}

            <div style={styles.quantitySection}>

              <h3
                style={
                  styles.sectionTitle
                }
              >
                Quantity
              </h3>

              <div
                style={
                  styles.quantityControl
                }
              >
                <button
                  onClick={
                    decreaseQuantity
                  }
                  disabled={quantity <= 1}
                  style={
                    styles.quantityButton
                  }
                >
                  −
                </button>

                <span
                  style={
                    styles.quantityValue
                  }
                >
                  {quantity}
                </span>

                <button
                  onClick={
                    increaseQuantity
                  }
                  disabled={quantity >= availableVariantStock}
                  style={
                    styles.quantityButton
                  }
                >
                  +
                </button>
              </div>

            </div>

            {/* TOTAL */}

            <div style={styles.totalRow}>

              <span>
                Total
              </span>

              <strong>
                {formatPrice(
                  totalPrice
                )}
              </strong>

            </div>

            {/* ACTIONS */}

            <div style={styles.actions}>

              <button
                onClick={
                  handleAddToCart
                }
                disabled={
                  cartLoading ||
                  outOfStock
                }
                style={{
                  ...styles.cartButton,
                  ...(outOfStock
                    ? styles.disabledButton
                    : {}),
                }}
              >
                {cartLoading
                  ? "Processing..."
                  : "🛒 Add to Cart"}
              </button>

              <button
                onClick={
                  handleBuyNow
                }
                disabled={
                  cartLoading ||
                  outOfStock
                }
                style={{
                  ...styles.buyButton,
                  ...(outOfStock
                    ? styles.disabledButton
                    : {}),
                }}
              >
                Buy Now
              </button>

            </div>

            {/* TRUST */}

            <div style={styles.trustGrid}>

              <div style={styles.trustItem}>
                <span>🚚</span>
                <div>
                  <strong>
                    Fast Delivery
                  </strong>
                  <small>
                    Delivered to your
                    doorstep
                  </small>
                </div>
              </div>

              <div style={styles.trustItem}>
                <span>↩️</span>
                <div>
                  <strong>
                    Easy Returns
                  </strong>
                  <small>
                    Simple return policy
                  </small>
                </div>
              </div>

              <div style={styles.trustItem}>
                <span>🔒</span>
                <div>
                  <strong>
                    Secure Payment
                  </strong>
                  <small>
                    100% secure checkout
                  </small>
                </div>
              </div>

              <div style={styles.trustItem}>
                <span>✓</span>
                <div>
                  <strong>
                    Quality Assured
                  </strong>
                  <small>
                    Premium products
                  </small>
                </div>
              </div>

            </div>

          </div>
        </section>

        {/* =================================================
            FEATURES
        ================================================= */}

        <section style={styles.features}>

          <div>
            <span>✦</span>
            <strong>
              Premium Quality
            </strong>
            <p>
              Carefully selected fashion
              for your wardrobe.
            </p>
          </div>

          <div>
            <span>🚚</span>
            <strong>
              Fast Shipping
            </strong>
            <p>
              Get your favourite styles
              delivered quickly.
            </p>
          </div>

          <div>
            <span>🔒</span>
            <strong>
              Secure Shopping
            </strong>
            <p>
              Your payments and account
              stay protected.
            </p>
          </div>

          <div>
            <span>♥</span>
            <strong>
              Made for You
            </strong>
            <p>
              Fashion selected to help
              you express yourself.
            </p>
          </div>

        </section>

        {/* =================================================
            BACK TO SHOP
        ================================================= */}

        <div style={styles.backSection}>

          <button
            onClick={() =>
              navigate("/products")
            }
            style={
              styles.backButton
            }
          >
            ← Continue Shopping
          </button>

        </div>

      </div>
    </Layout>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles: {
  [key: string]: React.CSSProperties;
} = {

  page: {
    width: "100%",
    maxWidth: "1350px",
    margin: "0 auto",
  },

  // ===================================================
  // LOADING
  // ===================================================

  loading: {
    minHeight: "500px",

    display: "flex",
    flexDirection: "column",

    alignItems: "center",
    justifyContent: "center",

    textAlign: "center",

    color: "#52605a",
  },

  spinner: {
    width: "38px",
    height: "38px",

    border:
      "3px solid #dcebe4",

    borderTopColor:
      "#159765",

    borderRadius: "50%",

    marginBottom: "20px",
  },

  // ===================================================
  // ERROR
  // ===================================================

  errorPage: {
    minHeight: "450px",

    display: "flex",
    flexDirection: "column",

    alignItems: "center",
    justifyContent: "center",

    textAlign: "center",
  },

  errorIcon: {
    fontSize: "50px",
    marginBottom: "15px",
  },

  primaryButton: {
    border: "none",

    borderRadius: "8px",

    padding: "13px 22px",

    backgroundColor:
      "#159765",

    color: "#ffffff",

    fontWeight: 750,

    cursor: "pointer",
  },

  // ===================================================
  // BREADCRUMB
  // ===================================================

  breadcrumb: {
    display: "flex",

    alignItems: "center",

    gap: "8px",

    marginBottom: "25px",

    color: "#87918c",

    fontSize: "12px",

    flexWrap: "wrap",
  },

  breadcrumbButton: {
    border: "none",

    background: "transparent",

    padding: 0,

    color: "#159765",

    cursor: "pointer",

    fontWeight: 700,
  },

  // ===================================================
  // PRODUCT SECTION
  // ===================================================

  productSection: {
    display: "grid",

    gridTemplateColumns:
      "minmax(0, 1.1fr) minmax(400px, 0.9fr)",

    gap: "60px",

    alignItems: "start",
  },

  // ===================================================
  // GALLERY
  // ===================================================

  gallery: {
    display: "grid",

    gridTemplateColumns:
      "80px minmax(0, 1fr)",

    gap: "15px",

    minWidth: 0,
  },

  thumbnails: {
    display: "flex",

    flexDirection: "column",

    gap: "12px",
  },

  thumbnail: {
    width: "78px",
    height: "95px",

    padding: "0",

    border:
      "1px solid #e3eae6",

    borderRadius: "7px",

    overflow: "hidden",

    backgroundColor: "#f5f7f6",

    cursor: "pointer",
  },

  thumbnailActive: {
    border:
      "2px solid #159765",
  },

  thumbnailImage: {
    width: "100%",
    height: "100%",

    objectFit: "cover",
  },

  mainImageBox: {
    position: "relative",

    minHeight: "620px",

    borderRadius: "10px",

    overflow: "hidden",

    backgroundColor: "#f4f6f5",
  },

  mainImage: {
    width: "100%",
    height: "620px",

    objectFit: "cover",

    display: "block",
  },

  imagePlaceholder: {
    width: "100%",
    height: "620px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    fontSize: "100px",
  },

  discountBadge: {
    position: "absolute",

    top: "18px",
    left: "18px",

    zIndex: 2,

    padding: "8px 11px",

    borderRadius: "5px",

    backgroundColor:
      "#159765",

    color: "#ffffff",

    fontSize: "11px",
    fontWeight: 800,
  },

  largeWishlist: {
    position: "absolute",

    top: "15px",
    right: "15px",

    zIndex: 3,

    width: "46px",
    height: "46px",

    border: "none",

    borderRadius: "50%",

    backgroundColor:
      "rgba(255,255,255,0.95)",

    color: "#26332d",

    fontSize: "27px",

    cursor: "pointer",

    boxShadow:
      "0 5px 20px rgba(0,0,0,0.10)",
  },

  wishlisted: {
    color: "#e44761",
  },

  // ===================================================
  // INFO
  // ===================================================

  info: {
    minWidth: 0,

    paddingTop: "5px",
  },

  brand: {
    color: "#159765",

    fontSize: "11px",

    fontWeight: 800,

    letterSpacing: "2px",

    textTransform: "uppercase",

    marginBottom: "12px",
  },

  productName: {
    margin: 0,

    color: "#17221d",

    fontSize:
      "clamp(30px, 4vw, 45px)",

    lineHeight: 1.08,

    letterSpacing: "-1.5px",
  },

  ratingRow: {
    display: "flex",

    alignItems: "center",

    gap: "8px",

    marginTop: "17px",

    color: "#52605a",

    fontSize: "13px",
  },

  stars: {
    color: "#f5b400",

    letterSpacing: "2px",
  },

  reviewText: {
    color: "#8c9691",

    paddingLeft: "5px",

    borderLeft:
      "1px solid #dce3df",
  },

  priceBlock: {
    display: "flex",

    alignItems: "center",

    gap: "12px",

    flexWrap: "wrap",

    marginTop: "25px",
  },

  price: {
    color: "#17221d",

    fontSize: "30px",
  },

  originalPrice: {
    color: "#9ca59f",

    fontSize: "15px",

    textDecoration:
      "line-through",
  },

  saveBadge: {
    padding: "5px 8px",

    borderRadius: "5px",

    backgroundColor: "#edf8f3",

    color: "#159765",

    fontSize: "11px",

    fontWeight: 800,
  },

  taxText: {
    marginTop: "7px",

    color: "#8b9590",

    fontSize: "11px",
  },

  divider: {
    height: "1px",

    backgroundColor: "#e7ece9",

    margin:
      "25px 0",
  },

  sectionTitle: {
    margin: 0,

    color: "#26332d",

    fontSize: "14px",

    fontWeight: 800,
  },

  description: {
    color: "#69746e",

    fontSize: "14px",

    lineHeight: 1.7,

    margin:
      "10px 0 0",
  },

  // ===================================================
  // OPTIONS
  // ===================================================

  optionSection: {
    marginTop: "25px",
  },

  optionHeader: {
    display: "flex",

    alignItems: "center",

    justifyContent: "space-between",

    marginBottom: "12px",
  },

  sizeGuide: {
    border: "none",

    background: "transparent",

    color: "#159765",

    fontSize: "11px",

    fontWeight: 700,

    cursor: "pointer",
  },

  options: {
    display: "flex",

    gap: "8px",

    flexWrap: "wrap",

    marginTop: "12px",
  },

  sizeButton: {
    minWidth: "48px",

    padding: "11px 15px",

    border:
      "1px solid #d7e0db",

    borderRadius: "6px",

    backgroundColor: "#ffffff",

    color: "#52605a",

    cursor: "pointer",

    fontWeight: 700,

    fontSize: "12px",
  },

  sizeButtonActive: {
    borderColor:
      "#159765",

    backgroundColor:
      "#159765",

    color: "#ffffff",
  },

  selectedOption: {
    color: "#159765",
    fontWeight: 700,
  },

  colorOptions: {
    display: "flex",

    gap: "8px",

    flexWrap: "wrap",

    marginTop: "12px",
  },

  colorButton: {
    padding: "9px 14px",

    border:
      "1px solid #d7e0db",

    borderRadius: "20px",

    backgroundColor: "#ffffff",

    color: "#52605a",

    cursor: "pointer",

    fontSize: "12px",
  },

  colorButtonActive: {
    borderColor:
      "#159765",

    color: "#159765",

    fontWeight: 800,

    backgroundColor:
      "#edf8f3",
  },

  // ===================================================
  // STOCK
  // ===================================================

  stockBox: {
    display: "flex",

    justifyContent:
      "space-between",

    gap: "15px",

    marginTop: "25px",

    padding: "13px 15px",

    borderRadius: "7px",

    backgroundColor:
      "#f6f9f7",

    color: "#159765",

    fontSize: "12px",

    fontWeight: 700,
  },

  // ===================================================
  // QUANTITY
  // ===================================================

  quantitySection: {
    display: "flex",

    alignItems: "center",

    justifyContent:
      "space-between",

    marginTop: "23px",

    gap: "20px",
  },

  quantityControl: {
    display: "flex",

    alignItems: "center",

    border:
      "1px solid #d9e1dd",

    borderRadius: "7px",

    overflow: "hidden",
  },

  quantityButton: {
    width: "40px",
    height: "38px",

    border: "none",

    backgroundColor: "#f6f8f7",

    color: "#26332d",

    fontSize: "20px",

    cursor: "pointer",
  },

  quantityValue: {
    minWidth: "45px",

    textAlign: "center",

    fontWeight: 700,

    color: "#26332d",
  },

  totalRow: {
    display: "flex",

    alignItems: "center",

    justifyContent:
      "space-between",

    marginTop: "20px",

    paddingTop: "18px",

    borderTop:
      "1px solid #e7ece9",

    color: "#69746e",

    fontSize: "13px",
  },

  // ===================================================
  // ACTIONS
  // ===================================================

  actions: {
    display: "grid",

    gridTemplateColumns:
      "1fr 1fr",

    gap: "10px",

    marginTop: "15px",
  },

  cartButton: {
    minHeight: "52px",

    border:
      "1px solid #159765",

    borderRadius: "7px",

    backgroundColor:
      "#ffffff",

    color: "#159765",

    fontSize: "14px",

    fontWeight: 800,

    cursor: "pointer",
  },

  buyButton: {
    minHeight: "52px",

    border: "none",

    borderRadius: "7px",

    backgroundColor:
      "#159765",

    color: "#ffffff",

    fontSize: "14px",

    fontWeight: 800,

    cursor: "pointer",
  },

  disabledButton: {
    opacity: 0.5,

    cursor: "not-allowed",
  },

  // ===================================================
  // TRUST
  // ===================================================

  trustGrid: {
    display: "grid",

    gridTemplateColumns:
      "1fr 1fr",

    gap: "10px",

    marginTop: "20px",
  },

  trustItem: {
    display: "flex",

    alignItems: "center",

    gap: "9px",

    padding: "11px",

    border:
      "1px solid #edf1ef",

    borderRadius: "7px",

    backgroundColor:
      "#fafcfb",
  },

  trustItemSpan: {
    fontSize: "19px",
  },

  trustItemStrong: {
    display: "block",

    color: "#26332d",

    fontSize: "10px",
  },

  trustItemSmall: {
    display: "block",

    marginTop: "3px",

    color: "#929b96",

    fontSize: "9px",
  },

  // ===================================================
  // FEATURES
  // ===================================================

  features: {
    display: "grid",

    gridTemplateColumns:
      "repeat(4, 1fr)",

    gap: "1px",

    marginTop: "70px",

    border:
      "1px solid #e4ebe7",

    borderRadius: "10px",

    overflow: "hidden",

    backgroundColor:
      "#e4ebe7",
  },

  featureItem: {
    padding: "25px",

    backgroundColor:
      "#ffffff",
  },

  featureItemSpan: {
    display: "block",

    fontSize: "20px",

    marginBottom: "10px",
  },

  featureItemStrong: {
    color: "#26332d",

    fontSize: "13px",
  },

  featureItemP: {
    margin:
      "7px 0 0",

    color: "#89938e",

    fontSize: "11px",

    lineHeight: 1.5,
  },

  // ===================================================
  // BACK
  // ===================================================

  backSection: {
    textAlign: "center",

    padding:
      "35px 0 10px",
  },

  backButton: {
    border: "none",

    backgroundColor:
      "transparent",

    color: "#159765",

    fontSize: "13px",

    fontWeight: 800,

    cursor: "pointer",
  },
};

export default ProductDetails;