import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import API, { addToWishlist, getWishlist, removeWishlist } from "../api";

// =====================================================
// TYPES
// =====================================================

interface ProductVariantSummary {
  id: number;
  size?: string | null;
  color?: string | null;
  pricePaise: number;
  inventory?: { quantity: number; reservedQty: number } | null;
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
  variants?: ProductVariantSummary[];
  gender?: string;
  size?: string;
  color?: string;
  discount?: number;
  originalPrice?: number;
}

// =====================================================
// PRODUCTS PAGE
// =====================================================

const Products: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // ---------------------------------------------------
  // STATE
  // ---------------------------------------------------

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [audience, setAudience] = useState("");

  const [sort, setSort] = useState("featured");

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [wishlistItemIds, setWishlistItemIds] = useState<Record<number, number>>({});

  const [cartLoading, setCartLoading] = useState<number | null>(
    null
  );

  const [wishlistLoading, setWishlistLoading] =
    useState<number | null>(null);

  const [mobileFilters, setMobileFilters] =
    useState(false);

  const [loadError, setLoadError] = useState("");

  // ===================================================
  // LOAD PRODUCTS
  // ===================================================

  useEffect(() => {
    const initialSearch = searchParams.get("search") || searchParams.get("q") || "";
    setSearch(initialSearch);
    setAudience((searchParams.get("audience") || "").toUpperCase());
  }, [searchParams]);

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    getWishlist().then((response) => {
      const data: any = response.data;
      const list = Array.isArray(data) ? data : data?.wishlist || data?.items || data?.data || [];
      if (!Array.isArray(list)) return;
      const ids: number[] = [];
      const map: Record<number, number> = {};
      list.forEach((item: any) => {
        const productId = Number(item?.productId ?? item?.product?.id);
        const wishlistId = Number(item?.id);
        if (Number.isInteger(productId) && productId > 0) {
          ids.push(productId);
          if (Number.isInteger(wishlistId) && wishlistId > 0) map[productId] = wishlistId;
        }
      });
      setWishlistIds(ids);
      setWishlistItemIds(map);
    }).catch((error) => console.debug("Wishlist preload unavailable", error));
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setLoadError("");

      const currentAudience = (searchParams.get("audience") || "").toUpperCase();
      const response = await API.get("/products", {
        params: { page: 1, limit: 100, ...(currentAudience ? { audience: currentAudience } : {}) },
      });

      const data = response.data;

      let productList: Product[] = [];

      if (Array.isArray(data)) {
        productList = data;
      } else if (Array.isArray(data.products)) {
        productList = data.products;
      } else if (Array.isArray(data.data)) {
        productList = data.data;
      }

      setProducts(productList);
    } catch (error) {
      console.error(
        "Failed to load products:",
        error
      );
      setLoadError("We could not load the collection. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // AUTHENTICATION
  // ===================================================

  const requireLogin = (callback: () => void) => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login", {
        state: {
          from: "/products",
        },
      });

      return;
    }

    callback();
  };

  // ===================================================
  // ADD TO CART
  // ===================================================

  const handleAddToCart = async (
    product: Product
  ) => {
    // Variant products must be configured on the product page so the
    // customer cannot accidentally purchase an unspecified size/color.
    if (product.variants && product.variants.length > 0) {
      navigate(`/products/${product.id}`);
      return;
    }

    requireLogin(async () => {
      try {
        setCartLoading(product.id);

        await API.post("/cart", {
          productId: product.id,
          quantity: 1,
        });

        alert(`${product.name} added to cart.`);
      } catch (error: any) {
        console.error(
          "Add cart error:",
          error?.response?.data || error
        );

        alert(
          error?.response?.data?.message ||
            "Unable to add product to cart."
        );
      } finally {
        setCartLoading(null);
      }
    });
  };

  // ===================================================
  // WISHLIST
  // ===================================================

  const handleWishlist = async (
    product: Product
  ) => {
    requireLogin(async () => {
      try {
        setWishlistLoading(product.id);

        const existingWishlistId = wishlistItemIds[product.id];
        if (existingWishlistId) {
          await removeWishlist(existingWishlistId);
          setWishlistIds((previous) => previous.filter((id) => id !== product.id));
          setWishlistItemIds((previous) => {
            const next = { ...previous };
            delete next[product.id];
            return next;
          });
        } else {
          const response = await addToWishlist(product.id);
          const created = response.data?.item || response.data?.wishlist || response.data;
          const createdId = Number(created?.id);
          setWishlistIds((previous) => previous.includes(product.id) ? previous : [...previous, product.id]);
          if (Number.isInteger(createdId) && createdId > 0) {
            setWishlistItemIds((previous) => ({ ...previous, [product.id]: createdId }));
          }
        }
      } catch (error: any) {
        console.error(
          "Wishlist error:",
          error?.response?.data || error
        );

        alert(
          error?.response?.data?.message ||
            "Unable to update wishlist."
        );
      } finally {
        setWishlistLoading(null);
      }
    });
  };

  // ===================================================
  // CATEGORIES
  // ===================================================

  const categories = useMemo(() => {
    const values = products
      .map((product) =>
        typeof product.category === "string"
          ? product.category
          : product.category?.name
      )
      .filter((value): value is string => Boolean(value));

    return [
      "All",
      ...Array.from(new Set(values)),
    ];
  }, [products]);

  // ===================================================
  // FILTER + SORT
  // ===================================================

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search
    if (search.trim()) {
      const query = search
        .trim()
        .toLowerCase();

      result = result.filter((product) => {
        return (
          product.name
            ?.toLowerCase()
            .includes(query) ||
          product.brand
            ?.toLowerCase()
            .includes(query) ||
          (typeof product.category === "string"
            ? product.category
            : product.category?.name
          )?.toLowerCase().includes(query) ||
          product.description
            ?.toLowerCase()
            .includes(query)
        );
      });
    }

    // Category
    if (category !== "All") {
      result = result.filter(
        (product) =>
          (typeof product.category === "string"
          ? product.category
          : product.category?.name) === category
      );
    }

    // Minimum price
    if (minPrice !== "") {
      const minimum = Number(minPrice);

      if (!Number.isNaN(minimum)) {
        result = result.filter(
          (product) =>
            Number(product.price) >= minimum
        );
      }
    }

    // Maximum price
    if (maxPrice !== "") {
      const maximum = Number(maxPrice);

      if (!Number.isNaN(maximum)) {
        result = result.filter(
          (product) =>
            Number(product.price) <= maximum
        );
      }
    }

    // Sorting
    switch (sort) {
      case "price-low":
        result.sort(
          (a, b) =>
            Number(a.price) -
            Number(b.price)
        );
        break;

      case "price-high":
        result.sort(
          (a, b) =>
            Number(b.price) -
            Number(a.price)
        );
        break;

      case "name":
        result.sort((a, b) =>
          a.name.localeCompare(b.name)
        );
        break;

      case "discount":
        result.sort(
          (a, b) =>
            Number(b.discount || 0) -
            Number(a.discount || 0)
        );
        break;

      default:
        break;
    }

    return result;
  }, [
    products,
    search,
    category,
    minPrice,
    maxPrice,
    sort,
  ]);

  // ===================================================
  // CLEAR FILTERS
  // ===================================================

  const applySearchToUrl = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value.trim()) next.set("search", value.trim());
    else next.delete("search");
    next.delete("q");
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearch("");
    applySearchToUrl("");
    setCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setSort("featured");
    setAudience("");
    const next = new URLSearchParams(searchParams);
    next.delete("audience");
    setSearchParams(next, { replace: true });
  };

  // ===================================================
  // PRICE
  // ===================================================

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <Layout>
      <div style={styles.page}>

        {/* =================================================
            PAGE HERO
        ================================================= */}

        <section style={styles.pageHero}>

          <div>
            <span style={styles.eyebrow}>
              VASTRA COLLECTION
            </span>

            <h1 style={styles.pageTitle}>
              Discover your style.
            </h1>

            <p style={styles.pageSubtitle}>
              Explore premium fashion curated for
              every mood, moment and occasion.
            </p>
          </div>

          <div style={styles.heroBadge}>
            <strong>NEW</strong>
            <span>SEASON</span>
          </div>

        </section>

        {/* =================================================
            SEARCH
        ================================================= */}

        <div style={styles.searchSection}>

          <div style={styles.searchBox}>

            <span style={styles.searchIcon}>
              🔎
            </span>

            <input
              type="text"
              placeholder="Search clothes, brands, styles..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") applySearchToUrl(search);
              }}
              style={styles.searchInput}
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                style={styles.clearSearch}
              >
                ×
              </button>
            )}

          </div>

          <button
            onClick={() =>
              setMobileFilters(
                !mobileFilters
              )
            }
            style={styles.mobileFilterButton}
          >
            ☰ Filters
          </button>

        </div>

        {/* =================================================
            MAIN SHOP AREA
        ================================================= */}

        <div style={styles.shopLayout}>

          {/* =================================================
              SIDEBAR
          ================================================= */}

          <aside
            style={{
              ...styles.sidebar,
              ...(mobileFilters
                ? styles.sidebarMobile
                : {}),
            }}
          >

            <div style={styles.filterHeader}>

              <h3 style={styles.filterTitle}>
                Filters
              </h3>

              <button
                onClick={clearFilters}
                style={styles.clearButton}
              >
                Clear all
              </button>

            </div>

            {audience && (
              <div style={{ margin: "18px 0", padding: "12px 14px", borderRadius: 12, background: "#eef5f0", color: "#2b5c4b", fontWeight: 700 }}>
                {audience === "MEN" ? "Men's" : audience === "WOMEN" ? "Women's" : audience === "KIDS" ? "Kids'" : audience} collection
              </div>
            )}

            {/* CATEGORY */}

            <div style={styles.filterGroup}>

              <h4 style={styles.filterHeading}>
                Category
              </h4>

              <div style={styles.categoryList}>

                {categories.map(
                  (item) => (
                    <button
                      key={item}
                      onClick={() =>
                        setCategory(item)
                      }
                      style={{
                        ...styles.categoryButton,
                        ...(category === item
                          ? styles.categoryButtonActive
                          : {}),
                      }}
                    >
                      <span>
                        {item}
                      </span>

                      {category === item && (
                        <span>✓</span>
                      )}
                    </button>
                  )
                )}

              </div>

            </div>

            {/* PRICE */}

            <div style={styles.filterGroup}>

              <h4 style={styles.filterHeading}>
                Price Range
              </h4>

              <div style={styles.priceInputs}>

                <input
                  type="number"
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(event) =>
                    setMinPrice(
                      event.target.value
                    )
                  }
                  style={styles.priceInput}
                />

                <span>—</span>

                <input
                  type="number"
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(event) =>
                    setMaxPrice(
                      event.target.value
                    )
                  }
                  style={styles.priceInput}
                />

              </div>

            </div>

            {/* QUICK PRICE */}

            <div style={styles.filterGroup}>

              <h4 style={styles.filterHeading}>
                Quick Price
              </h4>

              <button
                onClick={() => {
                  setMinPrice("");
                  setMaxPrice("999");
                }}
                style={styles.quickPrice}
              >
                Under ₹999
              </button>

              <button
                onClick={() => {
                  setMinPrice("1000");
                  setMaxPrice("1999");
                }}
                style={styles.quickPrice}
              >
                ₹1,000 – ₹1,999
              </button>

              <button
                onClick={() => {
                  setMinPrice("2000");
                  setMaxPrice("4999");
                }}
                style={styles.quickPrice}
              >
                ₹2,000 – ₹4,999
              </button>

              <button
                onClick={() => {
                  setMinPrice("5000");
                  setMaxPrice("");
                }}
                style={styles.quickPrice}
              >
                ₹5,000+
              </button>

            </div>

            {/* MOBILE CLOSE */}

            <button
              onClick={() =>
                setMobileFilters(false)
              }
              style={styles.applyFilterButton}
            >
              Apply Filters
            </button>

          </aside>

          {/* =================================================
              PRODUCTS AREA
          ================================================= */}

          <main style={styles.productsArea}>

            {/* TOOLBAR */}

            <div style={styles.toolbar}>

              <div>

                <strong style={styles.resultCount}>
                  {filteredProducts.length}
                </strong>

                <span style={styles.resultText}>
                  {" "}
                  products found
                </span>

              </div>

              <select
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value)
                }
                style={styles.sortSelect}
              >
                <option value="featured">
                  Sort: Featured
                </option>

                <option value="price-low">
                  Price: Low to High
                </option>

                <option value="price-high">
                  Price: High to Low
                </option>

                <option value="discount">
                  Biggest Discount
                </option>

                <option value="name">
                  Name A–Z
                </option>
              </select>

            </div>

            {/* API ERROR */}

            {!loading && loadError && (
              <div style={styles.empty}>
                <div style={styles.emptyIcon}>!</div>
                <h2>Collection unavailable</h2>
                <p>{loadError}</p>
                <button onClick={loadProducts} style={styles.primaryButton}>Try Again</button>
              </div>
            )}

            {/* LOADING */}

            {loading && (
              <div style={styles.loading}>

                <div style={styles.spinner} />

                <h3>
                  Curating your collection...
                </h3>

                <p>
                  Please wait while we load
                  the latest styles.
                </p>

              </div>
            )}

            {/* EMPTY */}

            {!loading &&
              filteredProducts.length === 0 && (
                <div style={styles.empty}>

                  <div style={styles.emptyIcon}>
                    🔍
                  </div>

                  <h2>
                    We couldn't find that style.
                  </h2>

                  <p>
                    Try another search or clear
                    your filters.
                  </p>

                  <button
                    onClick={clearFilters}
                    style={styles.primaryButton}
                  >
                    Clear Filters
                  </button>

                </div>
              )}

            {/* PRODUCT GRID */}

            {!loading &&
              filteredProducts.length > 0 && (
                <div style={styles.productGrid}>

                  {filteredProducts.map(
                    (product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        formatPrice={
                          formatPrice
                        }
                        isWishlisted={wishlistIds.includes(
                          product.id
                        )}
                        wishlistLoading={
                          wishlistLoading ===
                          product.id
                        }
                        cartLoading={
                          cartLoading ===
                          product.id
                        }
                        onProductClick={() =>
                          navigate(
                            `/products/${product.id}`
                          )
                        }
                        onWishlist={() =>
                          handleWishlist(
                            product
                          )
                        }
                        onCart={() =>
                          handleAddToCart(
                            product
                          )
                        }
                      />
                    )
                  )}

                </div>
              )}

          </main>

        </div>

        {/* =================================================
            BOTTOM CTA
        ================================================= */}

        <section style={styles.bottomCTA}>

          <div>

            <span style={styles.eyebrow}>
              VASTRA EXCLUSIVE
            </span>

            <h2>
              Your wardrobe deserves
              something new.
            </h2>

            <p>
              Discover pieces you'll love
              wearing again and again.
            </p>

          </div>

          <button
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: "smooth",
              })
            }
            style={styles.bottomButton}
          >
            Explore Collection ↑
          </button>

        </section>

      </div>
    </Layout>
  );
};

// =====================================================
// PRODUCT CARD
// =====================================================

interface ProductCardProps {
  product: Product;
  formatPrice: (price: number) => string;
  isWishlisted: boolean;
  wishlistLoading: boolean;
  cartLoading: boolean;
  onProductClick: () => void;
  onWishlist: () => void;
  onCart: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  formatPrice,
  isWishlisted,
  wishlistLoading,
  cartLoading,
  onProductClick,
  onWishlist,
  onCart,
}) => {
  const [imageError, setImageError] =
    useState(false);

  const originalPrice =
    product.originalPrice ||
    (product.discount
      ? Math.round(
          product.price /
            (1 - product.discount / 100)
        )
      : undefined);

  const outOfStock =
    product.stock !== undefined &&
    product.stock <= 0;

  return (
    <article style={styles.productCard}>

      {/* IMAGE */}

      <div
        style={styles.productImageContainer}
        onClick={onProductClick}
      >

        {/* BADGES */}

        <div style={styles.badges}>

          {product.discount ? (
            <span style={styles.discountBadge}>
              -{product.discount}%
            </span>
          ) : null}

          {product.stock !== undefined &&
            product.stock > 0 &&
            product.stock <= 5 && (
              <span style={styles.lowStockBadge}>
                Almost gone
              </span>
            )}

        </div>

        {/* WISHLIST */}

        <button
          onClick={(event) => {
            event.stopPropagation();
            onWishlist();
          }}
          disabled={wishlistLoading}
          style={{
            ...styles.wishlistButton,
            ...(isWishlisted
              ? styles.wishlistActive
              : {}),
          }}
          aria-label="Add to wishlist"
        >
          {wishlistLoading
            ? "..."
            : isWishlisted
            ? "♥"
            : "♡"}
        </button>

        {/* IMAGE */}

        {!imageError &&
        product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            style={styles.productImage}
            onError={() =>
              setImageError(true)
            }
          />
        ) : (
          <div
            style={
              styles.productImagePlaceholder
            }
          >
            👕
          </div>
        )}

        {/* QUICK VIEW */}

        <div style={styles.quickView}>
          View Details →
        </div>

      </div>

      {/* DETAILS */}

      <div style={styles.productDetails}>

        {product.brand && (
          <span style={styles.brand}>
            {product.brand}
          </span>
        )}

        <h3
          style={styles.productName}
          onClick={onProductClick}
        >
          {product.name}
        </h3>

        {product.description && (
          <p style={styles.description}>
            {product.description}
          </p>
        )}

        <div style={styles.rating}>
          <span>★★★★★</span>
          <small>
            Loved by Vastra shoppers
          </small>
        </div>

        <div style={styles.priceRow}>

          <strong style={styles.price}>
            {formatPrice(product.price)}
          </strong>

          {originalPrice && (
            <span
              style={styles.originalPrice}
            >
              {formatPrice(originalPrice)}
            </span>
          )}

        </div>

        <button
          onClick={onCart}
          disabled={
            cartLoading || outOfStock
          }
          style={{
            ...styles.cartButton,
            ...(outOfStock
              ? styles.disabledButton
              : {}),
          }}
        >
          {outOfStock
            ? "Out of Stock"
            : product.variants?.length
            ? "Choose Size & Color"
            : cartLoading
            ? "Adding..."
            : "🛒 Add to Cart"}
        </button>

      </div>

    </article>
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
    maxWidth: "1400px",
    margin: "0 auto",
  },

  // ===================================================
  // HERO
  // ===================================================

  pageHero: {
    minHeight: "260px",

    padding: "45px 50px",

    borderRadius: "15px",

    background:
      "linear-gradient(120deg, #17221d 0%, #2c604c 100%)",

    color: "#ffffff",

    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",

    gap: "30px",

    marginBottom: "30px",

    boxSizing: "border-box",
  },

  eyebrow: {
    display: "block",

    color: "#72d5aa",

    fontSize: "11px",
    fontWeight: 800,

    letterSpacing: "2px",

    marginBottom: "10px",
  },

  pageTitle: {
    margin: 0,

    fontSize: "clamp(36px, 5vw, 55px)",

    letterSpacing: "-2px",

    lineHeight: 1.05,
  },

  pageSubtitle: {
    maxWidth: "550px",

    margin: "15px 0 0",

    color: "#c8d7d0",

    fontSize: "16px",
    lineHeight: 1.6,
  },

  heroBadge: {
    width: "125px",
    height: "125px",

    flexShrink: 0,

    border:
      "1px solid rgba(255,255,255,0.4)",

    borderRadius: "50%",

    display: "flex",
    flexDirection: "column",

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(255,255,255,0.08)",
  },

  // ===================================================
  // SEARCH
  // ===================================================

  searchSection: {
    display: "flex",

    gap: "12px",

    marginBottom: "30px",
  },

  searchBox: {
    flex: 1,

    height: "54px",

    display: "flex",
    alignItems: "center",

    border:
      "1px solid #dce5e0",

    borderRadius: "9px",

    backgroundColor: "#ffffff",

    padding: "0 15px",

    boxSizing: "border-box",
  },

  searchIcon: {
    fontSize: "18px",
    marginRight: "10px",
  },

  searchInput: {
    flex: 1,

    border: "none",
    outline: "none",

    fontSize: "15px",

    color: "#26332d",

    backgroundColor: "transparent",
  },

  clearSearch: {
    border: "none",

    background: "transparent",

    fontSize: "22px",

    color: "#89948e",

    cursor: "pointer",
  },

  mobileFilterButton: {
    display: "none",

    border: "none",
    borderRadius: "9px",

    backgroundColor: "#17221d",
    color: "#ffffff",

    padding: "0 18px",

    fontWeight: 700,

    cursor: "pointer",
  },

  // ===================================================
  // SHOP
  // ===================================================

  shopLayout: {
    display: "grid",

    gridTemplateColumns:
      "240px minmax(0, 1fr)",

    gap: "30px",

    alignItems: "start",
  },

  sidebar: {
    position: "sticky",
    top: "20px",

    padding: "22px",

    border:
      "1px solid #e4ebe7",

    borderRadius: "11px",

    backgroundColor: "#ffffff",
  },

  sidebarMobile: {},

  filterHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",

    paddingBottom: "18px",

    borderBottom:
      "1px solid #edf1ef",
  },

  filterTitle: {
    margin: 0,

    fontSize: "19px",

    color: "#17221d",
  },

  clearButton: {
    border: "none",

    background: "transparent",

    color: "#159765",

    fontSize: "12px",
    fontWeight: 700,

    cursor: "pointer",
  },

  filterGroup: {
    padding:
      "20px 0",

    borderBottom:
      "1px solid #edf1ef",
  },

  filterHeading: {
    margin:
      "0 0 13px",

    color: "#26332d",

    fontSize: "13px",
    fontWeight: 800,

    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },

  categoryList: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  categoryButton: {
    width: "100%",

    display: "flex",
    justifyContent: "space-between",

    border: "none",

    borderRadius: "6px",

    background: "transparent",

    color: "#65706a",

    padding: "9px 10px",

    textAlign: "left",

    cursor: "pointer",

    fontSize: "13px",
  },

  categoryButtonActive: {
    backgroundColor: "#edf8f3",

    color: "#159765",

    fontWeight: 750,
  },

  priceInputs: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },

  priceInput: {
    width: "100%",

    minWidth: 0,

    border:
      "1px solid #dce5e0",

    borderRadius: "6px",

    padding: "9px",

    boxSizing: "border-box",

    outline: "none",

    fontSize: "12px",
  },

  quickPrice: {
    width: "100%",

    border: "none",

    background: "transparent",

    color: "#68746e",

    textAlign: "left",

    padding: "7px 0",

    cursor: "pointer",

    fontSize: "13px",
  },

  applyFilterButton: {
    display: "none",

    width: "100%",

    border: "none",

    borderRadius: "7px",

    backgroundColor: "#159765",
    color: "#ffffff",

    padding: "12px",

    fontWeight: 700,

    cursor: "pointer",
  },

  // ===================================================
  // PRODUCTS
  // ===================================================

  productsArea: {
    minWidth: 0,
  },

  toolbar: {
    minHeight: "48px",

    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",

    gap: "15px",

    marginBottom: "18px",
  },

  resultCount: {
    color: "#17221d",
    fontSize: "15px",
  },

  resultText: {
    color: "#87918c",
    fontSize: "13px",
  },

  sortSelect: {
    border:
      "1px solid #dce5e0",

    borderRadius: "7px",

    padding: "10px 12px",

    backgroundColor: "#ffffff",

    color: "#26332d",

    outline: "none",

    cursor: "pointer",

    fontSize: "13px",
  },

  productGrid: {
    display: "grid",

    gridTemplateColumns:
      "repeat(3, minmax(0, 1fr))",

    gap: "20px",
  },

  productCard: {
    minWidth: 0,

    border:
      "1px solid #e8eeeb",

    borderRadius: "11px",

    backgroundColor: "#ffffff",

    overflow: "hidden",

    transition:
      "transform 0.2s ease, box-shadow 0.2s ease",
  },

  productImageContainer: {
    height: "340px",

    position: "relative",

    backgroundColor: "#f3f5f4",

    cursor: "pointer",

    overflow: "hidden",
  },

  productImage: {
    width: "100%",
    height: "100%",

    objectFit: "cover",

    display: "block",
  },

  productImagePlaceholder: {
    width: "100%",
    height: "100%",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    fontSize: "60px",
  },

  badges: {
    position: "absolute",

    top: "12px",
    left: "12px",

    zIndex: 3,

    display: "flex",
    flexDirection: "column",

    gap: "6px",
  },

  discountBadge: {
    padding: "6px 8px",

    borderRadius: "5px",

    backgroundColor: "#159765",
    color: "#ffffff",

    fontSize: "10px",
    fontWeight: 800,
  },

  lowStockBadge: {
    padding: "6px 8px",

    borderRadius: "5px",

    backgroundColor: "#fff3df",
    color: "#a56700",

    fontSize: "10px",
    fontWeight: 800,
  },

  wishlistButton: {
    position: "absolute",

    top: "12px",
    right: "12px",

    zIndex: 4,

    width: "38px",
    height: "38px",

    border: "none",

    borderRadius: "50%",

    backgroundColor: "#ffffff",

    color: "#26332d",

    fontSize: "21px",

    cursor: "pointer",

    boxShadow:
      "0 4px 12px rgba(0,0,0,0.08)",
  },

  wishlistActive: {
    color: "#e44761",
  },

  quickView: {
    position: "absolute",

    left: "12px",
    right: "12px",
    bottom: "12px",

    padding: "10px",

    borderRadius: "6px",

    backgroundColor:
      "rgba(255,255,255,0.94)",

    color: "#17221d",

    textAlign: "center",

    fontSize: "12px",
    fontWeight: 750,
  },

  productDetails: {
    padding: "17px",
  },

  brand: {
    display: "block",

    marginBottom: "5px",

    color: "#159765",

    fontSize: "10px",
    fontWeight: 800,

    letterSpacing: "1.2px",

    textTransform: "uppercase",
  },

  productName: {
    margin: 0,

    color: "#26332d",

    fontSize: "15px",
    fontWeight: 750,

    cursor: "pointer",

    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  description: {
    margin:
      "7px 0 0",

    color: "#87918c",

    fontSize: "12px",

    lineHeight: 1.5,

    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",

    overflow: "hidden",
  },

  rating: {
    display: "flex",
    alignItems: "center",
    gap: "7px",

    marginTop: "10px",
  },

  ratingSpan: {
    color: "#f4b400",
  },

  ratingSmall: {
    color: "#98a19c",
    fontSize: "10px",
  },

  priceRow: {
    display: "flex",
    alignItems: "center",

    gap: "8px",

    marginTop: "10px",
  },

  price: {
    color: "#17221d",
    fontSize: "18px",
  },

  originalPrice: {
    color: "#9ba49f",

    fontSize: "12px",

    textDecoration: "line-through",
  },

  cartButton: {
    width: "100%",

    marginTop: "14px",

    padding: "11px",

    border: "none",

    borderRadius: "7px",

    backgroundColor: "#159765",
    color: "#ffffff",

    fontSize: "13px",
    fontWeight: 750,

    cursor: "pointer",
  },

  disabledButton: {
    backgroundColor: "#b5beb9",
    cursor: "not-allowed",
  },

  // ===================================================
  // LOADING / EMPTY
  // ===================================================

  loading: {
    minHeight: "400px",

    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",

    textAlign: "center",

    color: "#68746e",
  },

  spinner: {
    width: "35px",
    height: "35px",

    border:
      "3px solid #dcebe4",

    borderTopColor: "#159765",

    borderRadius: "50%",

    marginBottom: "15px",
  },

  empty: {
    padding: "80px 20px",

    textAlign: "center",

    backgroundColor: "#f7faf8",

    borderRadius: "12px",
  },

  emptyIcon: {
    fontSize: "50px",

    marginBottom: "15px",
  },

  primaryButton: {
    border: "none",

    borderRadius: "8px",

    padding: "13px 20px",

    backgroundColor: "#159765",
    color: "#ffffff",

    fontWeight: 750,

    cursor: "pointer",
  },

  // ===================================================
  // BOTTOM CTA
  // ===================================================

  bottomCTA: {
    marginTop: "60px",

    padding: "45px",

    borderRadius: "13px",

    background:
      "linear-gradient(110deg, #edf8f3, #ffffff)",

    display: "flex",

    justifyContent: "space-between",
    alignItems: "center",

    gap: "25px",
  },

  bottomCTAHeading: {
    margin: 0,
  },

  bottomButton: {
    flexShrink: 0,

    border: "none",

    borderRadius: "8px",

    padding: "14px 22px",

    backgroundColor: "#17221d",
    color: "#ffffff",

    fontWeight: 750,

    cursor: "pointer",
  },
};

export default Products;