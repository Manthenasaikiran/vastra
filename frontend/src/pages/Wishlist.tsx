import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import {
  getWishlist,
  removeWishlist,
  addToCart,
} from "../api";

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  brand?: string;
  imageUrl?: string;
  stock?: number;
  category?: string;
}

interface WishlistItem {
  id: number;
  productId?: number;
  product?: Product;
}

const Wishlist: React.FC = () => {
  const navigate = useNavigate();

  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] =
    useState<number | null>(null);
  const [addingId, setAddingId] =
    useState<number | null>(null);

  // ==========================================
  // LOAD WISHLIST
  // ==========================================

  const loadWishlist = async () => {
    try {
      setLoading(true);

      const response = await getWishlist();

      console.log(
        "WISHLIST RESPONSE:",
        response.data
      );

      const data = response.data;

      let wishlistItems: WishlistItem[] = [];

      if (Array.isArray(data)) {
        wishlistItems = data;
      } else if (Array.isArray(data?.wishlist)) {
        wishlistItems = data.wishlist;
      } else if (Array.isArray(data?.items)) {
        wishlistItems = data.items;
      } else if (Array.isArray(data?.data)) {
        wishlistItems = data.data;
      }

      setItems(wishlistItems);
    } catch (error) {
      console.error(
        "Wishlist loading error:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  // ==========================================
  // GET PRODUCT
  // ==========================================

  const getProduct = (
    item: WishlistItem
  ): Product | null => {
    if (item.product) {
      return item.product;
    }

    return null;
  };

  // ==========================================
  // REMOVE WISHLIST
  // ==========================================

  const handleRemove = async (
    wishlistId: number
  ) => {
    try {
      setRemovingId(wishlistId);

      await removeWishlist(wishlistId);

      setItems((previous) =>
        previous.filter(
          (item) => item.id !== wishlistId
        )
      );
    } catch (error) {
      console.error(
        "Remove wishlist error:",
        error
      );

      alert(
        "Unable to remove item from wishlist."
      );
    } finally {
      setRemovingId(null);
    }
  };

  // ==========================================
  // ADD TO CART
  // ==========================================

  const handleAddToCart = async (
    product: Product
  ) => {
    try {
      setAddingId(product.id);

      await addToCart(product.id, 1);

      alert(
        `${product.name} added to your cart.`
      );
    } catch (error: any) {
      console.error(
        "Add to cart error:",
        error
      );

      alert(
        error?.response?.data?.message ||
          "Unable to add product to cart."
      );
    } finally {
      setAddingId(null);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <Layout>
        <div style={styles.loading}>
          <div style={styles.loadingLogo}>
            V
          </div>

          <div style={styles.loadingLine} />

          <p>
            Preparing your wishlist...
          </p>
        </div>
      </Layout>
    );
  }

  // ==========================================
  // EMPTY WISHLIST
  // ==========================================

  if (items.length === 0) {
    return (
      <Layout>
        <div style={styles.emptyPage}>
          <div style={styles.emptyHeart}>
            ♡
          </div>

          <p style={styles.emptyEyebrow}>
            YOUR CURATED COLLECTION
          </p>

          <h1 style={styles.emptyTitle}>
            Your wishlist is waiting.
          </h1>

          <p style={styles.emptyDescription}>
            Save the pieces you love and
            create your personal collection
            of Vastra favorites.
          </p>

          <button
            onClick={() =>
              navigate("/products")
            }
            style={styles.shopButton}
          >
            Discover Collection
            <span>→</span>
          </button>
        </div>
      </Layout>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <Layout>
      <div style={styles.page}>

        {/* ====================================
            PREMIUM HEADER
        ==================================== */}

        <section style={styles.hero}>
          <div>
            <div style={styles.heroLabel}>
              <span style={styles.heroHeart}>
                ♥
              </span>

              VASTRA COLLECTION
            </div>

            <h1 style={styles.heroTitle}>
              My Wishlist
            </h1>

            <p style={styles.heroDescription}>
              Pieces you've loved.
              <br />
              Moments waiting to become yours.
            </p>
          </div>

          <div style={styles.countCard}>
            <span style={styles.countNumber}>
              {items.length}
            </span>

            <span style={styles.countLabel}>
              SAVED
              <br />
              PIECES
            </span>
          </div>
        </section>

        {/* ====================================
            COLLECTION BAR
        ==================================== */}

        <div style={styles.collectionBar}>
          <div>
            <span style={styles.collectionTitle}>
              Your Curated Collection
            </span>

            <span style={styles.collectionCount}>
              {items.length}{" "}
              {items.length === 1
                ? "piece"
                : "pieces"}
            </span>
          </div>

          <button
            onClick={() =>
              navigate("/products")
            }
            style={styles.continueButton}
          >
            Continue Shopping →
          </button>
        </div>

        {/* ====================================
            PRODUCT GRID
        ==================================== */}

        <section style={styles.grid}>
          {items.map((item) => {
            const product =
              getProduct(item);

            if (!product) {
              return null;
            }

            const isRemoving =
              removingId === item.id;

            const isAdding =
              addingId === product.id;

            const isOutOfStock =
              product.stock !== undefined &&
              product.stock <= 0;

            return (
              <article
                key={item.id}
                style={styles.card}
              >

                {/* IMAGE */}

                <div
                  style={styles.imageContainer}
                  onClick={() =>
                    navigate(
                      `/products/${product.id}`
                    )
                  }
                >
                  <img
                    src={
                      product.imageUrl ||
                      "https://via.placeholder.com/600x750"
                    }
                    alt={product.name}
                    style={styles.productImage}
                  />

                  <div style={styles.imageOverlay} />

                  {/* TOP LABEL */}

                  <div style={styles.topLabel}>
                    VASTRA EDIT
                  </div>

                  {/* HEART */}

                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      handleRemove(item.id);
                    }}
                    disabled={isRemoving}
                    style={styles.heartButton}
                    aria-label="Remove from wishlist"
                  >
                    ♥
                  </button>

                  {/* QUICK VIEW */}

                  <div style={styles.quickView}>
                    View Details →
                  </div>
                </div>

                {/* PRODUCT INFO */}

                <div style={styles.productInfo}>

                  <div style={styles.brandRow}>
                    <span style={styles.brand}>
                      {product.brand ||
                        "VASTRA"}
                    </span>

                    {product.category && (
                      <span
                        style={
                          styles.category
                        }
                      >
                        {product.category}
                      </span>
                    )}
                  </div>

                  <h2
                    style={styles.productName}
                  >
                    {product.name}
                  </h2>

                  {product.description && (
                    <p
                      style={
                        styles.productDescription
                      }
                    >
                      {product.description}
                    </p>
                  )}

                  <div style={styles.priceRow}>
                    <span
                      style={styles.price}
                    >
                      ₹
                      {Number(
                        product.price
                      ).toLocaleString(
                        "en-IN"
                      )}
                    </span>

                    {!isOutOfStock &&
                      product.stock !==
                        undefined && (
                        <span
                          style={
                            styles.stock
                          }
                        >
                          {product.stock}{" "}
                          available
                        </span>
                      )}
                  </div>

                  {/* ACTIONS */}

                  <div
                    style={
                      styles.actionContainer
                    }
                  >
                    <button
                      onClick={() =>
                        handleAddToCart(
                          product
                        )
                      }
                      disabled={
                        isAdding ||
                        isOutOfStock
                      }
                      style={{
                        ...styles.addButton,
                        opacity:
                          isOutOfStock
                            ? 0.5
                            : 1,
                      }}
                    >
                      {isAdding
                        ? "Adding..."
                        : isOutOfStock
                        ? "Out of Stock"
                        : "Add to Cart"}

                      {!isAdding &&
                        !isOutOfStock && (
                          <span>→</span>
                        )}
                    </button>

                    <button
                      onClick={() =>
                        handleRemove(item.id)
                      }
                      disabled={isRemoving}
                      style={
                        styles.removeButton
                      }
                    >
                      {isRemoving
                        ? "Removing..."
                        : "Remove"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* ====================================
            BOTTOM BRAND SECTION
        ==================================== */}

        <section style={styles.brandBanner}>
          <div>
            <p style={styles.bannerEyebrow}>
              VASTRA EXCLUSIVE
            </p>

            <h2 style={styles.bannerTitle}>
              Your style.
              <br />
              Your story.
            </h2>

            <p style={styles.bannerText}>
              Discover thoughtfully curated
              fashion designed to stay with
              you beyond the season.
            </p>
          </div>

          <button
            onClick={() =>
              navigate("/products")
            }
            style={styles.bannerButton}
          >
            Explore New Arrivals →
          </button>
        </section>
      </div>
    </Layout>
  );
};

// =====================================================
// PREMIUM STYLES
// =====================================================

const styles: {
  [key: string]: React.CSSProperties;
} = {

  page: {
    maxWidth: "1400px",
    margin: "0 auto",
    padding: "10px 20px 70px",
  },

  // ==========================================
  // HERO
  // ==========================================

  hero: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding:
      "55px 55px 50px",
    marginBottom: "30px",
    borderRadius: "24px",
    background:
      "linear-gradient(135deg, #eef7f2 0%, #f9fbfa 55%, #e4f1ea 100%)",
    border:
      "1px solid #dce9e1",
    position: "relative",
    overflow: "hidden",
  },

  heroLabel: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    color: "#159765",
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "2.5px",
  },

  heroHeart: {
    fontSize: "16px",
  },

  heroTitle: {
    margin:
      "12px 0 12px",
    fontSize: "52px",
    lineHeight: 1,
    letterSpacing: "-2px",
    color: "#17231e",
  },

  heroDescription: {
    margin: 0,
    fontSize: "16px",
    lineHeight: 1.7,
    color: "#68736e",
  },

  countCard: {
    width: "135px",
    height: "135px",
    borderRadius: "50%",
    background: "#ffffff",
    border:
      "1px solid #dce9e1",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    boxShadow:
      "0 15px 45px rgba(21,151,101,0.10)",
  },

  countNumber: {
    fontSize: "38px",
    lineHeight: 1,
    fontWeight: 800,
    color: "#159765",
  },

  countLabel: {
    marginTop: "7px",
    textAlign: "center",
    fontSize: "9px",
    lineHeight: 1.4,
    letterSpacing: "1.5px",
    fontWeight: 800,
    color: "#718079",
  },

  // ==========================================
  // COLLECTION BAR
  // ==========================================

  collectionBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "25px",
    padding:
      "10px 3px",
  },

  collectionTitle: {
    fontSize: "19px",
    fontWeight: 750,
    color: "#1d2823",
  },

  collectionCount: {
    marginLeft: "12px",
    color: "#8a938e",
    fontSize: "14px",
  },

  continueButton: {
    border:
      "1px solid #d8e0dc",
    background: "#fff",
    color: "#34413b",
    padding:
      "11px 17px",
    borderRadius: "9px",
    cursor: "pointer",
    fontWeight: 650,
  },

  // ==========================================
  // GRID
  // ==========================================

  grid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fill, minmax(280px, 1fr))",
    gap: "28px",
  },

  // ==========================================
  // CARD
  // ==========================================

  card: {
    background: "#fff",
    borderRadius: "18px",
    overflow: "hidden",
    border:
      "1px solid #e7ece9",
    boxShadow:
      "0 8px 30px rgba(25,40,32,0.055)",
    transition:
      "transform 0.25s ease, box-shadow 0.25s ease",
  },

  imageContainer: {
    position: "relative",
    height: "380px",
    background: "#f5f7f6",
    cursor: "pointer",
    overflow: "hidden",
  },

  productImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transition:
      "transform 0.45s ease",
  },

  imageOverlay: {
    position: "absolute",
    inset: 0,
    background:
      "linear-gradient(to bottom, rgba(0,0,0,0.04), transparent 45%, rgba(0,0,0,0.25))",
    pointerEvents: "none",
  },

  topLabel: {
    position: "absolute",
    top: "15px",
    left: "15px",
    padding:
      "7px 10px",
    borderRadius: "5px",
    background:
      "rgba(255,255,255,0.92)",
    color: "#315247",
    fontSize: "9px",
    fontWeight: 800,
    letterSpacing: "1.4px",
  },

  heartButton: {
    position: "absolute",
    top: "13px",
    right: "13px",
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    border:
      "1px solid rgba(255,255,255,0.8)",
    background:
      "rgba(255,255,255,0.92)",
    color: "#d95353",
    fontSize: "18px",
    cursor: "pointer",
    boxShadow:
      "0 4px 15px rgba(0,0,0,0.08)",
  },

  quickView: {
    position: "absolute",
    bottom: "15px",
    left: "15px",
    right: "15px",
    padding: "12px",
    borderRadius: "8px",
    textAlign: "center",
    background:
      "rgba(255,255,255,0.94)",
    color: "#1d3028",
    fontSize: "13px",
    fontWeight: 750,
  },

  // ==========================================
  // PRODUCT INFO
  // ==========================================

  productInfo: {
    padding: "21px",
  },

  brandRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
  },

  brand: {
    color: "#159765",
    fontSize: "10px",
    fontWeight: 850,
    letterSpacing: "1.8px",
  },

  category: {
    color: "#9aa29e",
    fontSize: "11px",
  },

  productName: {
    margin:
      "8px 0 7px",
    fontSize: "21px",
    lineHeight: 1.2,
    color: "#1b2722",
  },

  productDescription: {
    margin:
      "0 0 13px",
    fontSize: "13px",
    color: "#7b8580",
    lineHeight: 1.5,
  },

  priceRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    marginBottom: "17px",
  },

  price: {
    fontSize: "19px",
    fontWeight: 800,
    color: "#18231f",
  },

  stock: {
    fontSize: "11px",
    color: "#159765",
    fontWeight: 650,
  },

  actionContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "9px",
  },

  addButton: {
    width: "100%",
    border: "none",
    borderRadius: "9px",
    padding: "14px",
    background: "#159765",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 800,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
  },

  removeButton: {
    border: "none",
    background: "transparent",
    color: "#8b5757",
    fontSize: "12px",
    fontWeight: 650,
    cursor: "pointer",
    padding: "5px",
  },

  // ==========================================
  // BRAND BANNER
  // ==========================================

  brandBanner: {
    marginTop: "70px",
    padding:
      "45px 50px",
    borderRadius: "22px",
    background:
      "linear-gradient(135deg, #17251f, #263d33)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "30px",
    color: "#fff",
  },

  bannerEyebrow: {
    margin: 0,
    color: "#7bd2ac",
    fontSize: "10px",
    fontWeight: 850,
    letterSpacing: "2px",
  },

  bannerTitle: {
    margin:
      "10px 0 10px",
    fontSize: "34px",
    lineHeight: 1.1,
  },

  bannerText: {
    margin: 0,
    maxWidth: "500px",
    color: "#b9c7c0",
    lineHeight: 1.6,
    fontSize: "14px",
  },

  bannerButton: {
    border: "none",
    borderRadius: "9px",
    padding:
      "14px 21px",
    background: "#fff",
    color: "#183027",
    fontWeight: 800,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  // ==========================================
  // EMPTY
  // ==========================================

  emptyPage: {
    minHeight: "650px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "50px 20px",
  },

  emptyHeart: {
    width: "100px",
    height: "100px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#eef8f3",
    color: "#159765",
    fontSize: "50px",
    marginBottom: "25px",
  },

  emptyEyebrow: {
    margin: 0,
    color: "#159765",
    fontSize: "10px",
    fontWeight: 850,
    letterSpacing: "2px",
  },

  emptyTitle: {
    margin:
      "12px 0 12px",
    fontSize: "38px",
    color: "#18241f",
  },

  emptyDescription: {
    maxWidth: "500px",
    color: "#7b8580",
    lineHeight: 1.7,
  },

  shopButton: {
    marginTop: "20px",
    border: "none",
    borderRadius: "9px",
    padding:
      "15px 24px",
    background: "#159765",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
    display: "flex",
    gap: "15px",
    alignItems: "center",
  },

  // ==========================================
  // LOADING
  // ==========================================

  loading: {
    minHeight: "600px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#68736e",
  },

  loadingLogo: {
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#159765",
    color: "#fff",
    fontSize: "27px",
    fontWeight: 800,
  },

  loadingLine: {
    width: "60px",
    height: "2px",
    background: "#159765",
    margin:
      "20px 0 12px",
  },
};

export default Wishlist;