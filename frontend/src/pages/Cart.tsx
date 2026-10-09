import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import {
  getCart,
  removeFromCart,
  updateCartQuantity,
} from "../api";

// =====================================================
// TYPES
// =====================================================

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  brand?: string;
  imageUrl?: string;
  stock?: number;
}

interface CartVariant {
  id: number;
  sku?: string;
  size?: string | null;
  color?: string | null;
  pricePaise?: number;
  inventory?: { quantity: number; reservedQty: number } | null;
}

interface CartItem {
  id: number;
  userId?: number;
  productId?: number;
  variantId?: number | null;
  quantity: number;
  product?: Product;
  variant?: CartVariant | null;

  // Supports APIs that return product fields directly
  name?: string;
  description?: string;
  price?: number;
  brand?: string;
  imageUrl?: string;
  stock?: number;
}

// =====================================================
// COMPONENT
// =====================================================

const Cart: React.FC = () => {
  const navigate = useNavigate();

  // ===================================================
  // STATE
  // ===================================================

  const [items, setItems] =
    useState<CartItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [updatingId, setUpdatingId] =
    useState<number | null>(null);

  // ===================================================
  // GET PRODUCT
  // ===================================================

  const getProduct = useCallback(
    (item: CartItem): Product | null => {
      // -----------------------------------------------
      // Normal Prisma response
      // -----------------------------------------------

      if (item.product) {
        return item.product;
      }

      // -----------------------------------------------
      // Fallback if backend returns flat object
      // -----------------------------------------------

      if (
        item.productId &&
        item.name
      ) {
        return {
          id: item.productId,
          name: item.name,
          description:
            item.description,
          price:
            Number(item.price || 0),
          brand: item.brand,
          imageUrl:
            item.imageUrl,
          stock:
            item.stock,
        };
      }

      return null;
    },
    []
  );

  // ===================================================
  // NORMALIZE CART RESPONSE
  // ===================================================

  const normalizeCart = (
    data: any
  ): CartItem[] => {
    if (Array.isArray(data)) {
      return data;
    }

    if (
      Array.isArray(data?.cart)
    ) {
      return data.cart;
    }

    if (
      Array.isArray(data?.items)
    ) {
      return data.items;
    }

    if (
      Array.isArray(data?.data)
    ) {
      return data.data;
    }

    if (
      Array.isArray(data?.cart?.items)
    ) {
      return data.cart.items;
    }

    return [];
  };

  // ===================================================
  // LOAD CART
  // ===================================================

  const loadCart = useCallback(
    async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await getCart();

        console.log(
          "================================"
        );

        console.log(
          "CART API RESPONSE:",
          response.data
        );

        console.log(
          "================================"
        );

        const cartItems =
          normalizeCart(
            response.data
          );

        console.log(
          "NORMALIZED CART:",
          cartItems
        );

        setItems(cartItems);
      } catch (err: any) {
        console.error(
          "LOAD CART ERROR:",
          err
        );

        // ---------------------------------------------
        // Unauthorized
        // ---------------------------------------------

        if (
          err?.response?.status ===
          401
        ) {
          localStorage.removeItem(
            "token"
          );

          localStorage.removeItem(
            "user"
          );

          localStorage.removeItem(
            "isLoggedIn"
          );

          navigate("/login", {
            replace: true,
            state: {
              from: "/cart",
            },
          });

          return;
        }

        setError(
          err?.response?.data
            ?.message ||
            "Unable to load your cart."
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate]
  );

  // ===================================================
  // INITIAL LOAD
  // ===================================================

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  // ===================================================
  // REMOVE ITEM
  // ===================================================

  const handleRemove = async (
    id: number
  ) => {
    if (updatingId !== null) {
      return;
    }

    try {
      setUpdatingId(id);
      setError("");

      console.log(
        "REMOVING CART ITEM:",
        id
      );

      await removeFromCart(id);

      // ---------------------------------------------
      // Remove immediately from UI
      // ---------------------------------------------

      setItems(
        (previous) =>
          previous.filter(
            (item) =>
              item.id !== id
          )
      );
    } catch (err: any) {
      console.error(
        "REMOVE CART ERROR:",
        err
      );

      setError(
        err?.response?.data
          ?.message ||
          "Unable to remove item."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ===================================================
  // UPDATE QUANTITY
  // ===================================================

  const handleQuantityChange =
    async (
      item: CartItem,
      newQuantity: number
    ) => {
      // ---------------------------------------------
      // Minimum quantity
      // ---------------------------------------------

      if (newQuantity < 1) {
        return;
      }

      // ---------------------------------------------
      // Don't allow another request
      // for the same item
      // ---------------------------------------------

      if (
        updatingId === item.id
      ) {
        return;
      }

      const product =
        getProduct(item);

      // ---------------------------------------------
      // Check stock
      // ---------------------------------------------

      if (
        product?.stock !==
          undefined &&
        product.stock !== null &&
        newQuantity >
          Number(product.stock)
      ) {
        setError(
          `Only ${product.stock} item${
            product.stock === 1
              ? ""
              : "s"
          } available in stock.`
        );

        return;
      }

      try {
        setError("");
        setUpdatingId(item.id);

        console.log(
          "================================"
        );

        console.log(
          "UPDATING CART"
        );

        console.log(
          "Cart ID:",
          item.id
        );

        console.log(
          "New Quantity:",
          newQuantity
        );

        console.log(
          "================================"
        );

        // ---------------------------------------------
        // IMPORTANT:
        // This calls:
        //
        // PATCH /cart/:id
        //
        // Body:
        // { quantity: newQuantity }
        // ---------------------------------------------

        const response =
          await updateCartQuantity(
            item.id,
            newQuantity
          );

        console.log(
          "UPDATE CART RESPONSE:",
          response.data
        );

        // ---------------------------------------------
        // Update local UI immediately
        // ---------------------------------------------

        setItems(
          (previous) =>
            previous.map(
              (current) =>
                current.id ===
                item.id
                  ? {
                      ...current,
                      quantity:
                        newQuantity,
                    }
                  : current
            )
        );
      } catch (err: any) {
        console.error(
          "UPDATE CART QUANTITY ERROR:",
          err
        );

        // ---------------------------------------------
        // 404 = backend route missing
        // ---------------------------------------------

        if (
          err?.response?.status ===
          404
        ) {
          setError(
            "Cart quantity API is not available. Backend needs PATCH /cart/:id."
          );
        } else {
          setError(
            err?.response?.data
              ?.message ||
              "Unable to update quantity."
          );
        }
      } finally {
        setUpdatingId(null);
      }
    };

  // ===================================================
  // DECREASE
  // ===================================================

  const decreaseQuantity = (
    item: CartItem
  ) => {
    if (
      item.quantity <= 1
    ) {
      return;
    }

    handleQuantityChange(
      item,
      item.quantity - 1
    );
  };

  // ===================================================
  // INCREASE
  // ===================================================

  const increaseQuantity = (
    item: CartItem
  ) => {
    const product =
      getProduct(item);

    // ---------------------------------------------
    // Check stock
    // ---------------------------------------------

    if (
      product?.stock !==
        undefined &&
      product.stock !== null &&
      item.quantity >=
        Number(product.stock)
    ) {
      setError(
        `Only ${product.stock} item${
          product.stock === 1
            ? ""
            : "s"
        } available in stock.`
      );

      return;
    }

    handleQuantityChange(
      item,
      item.quantity + 1
    );
  };

  // ===================================================
  // TOTALS
  // ===================================================

  const subtotal = useMemo(
    () => {
      return items.reduce(
        (
          total,
          item
        ) => {
          const product =
            getProduct(item);

          if (!product) {
            return total;
          }

          const price =
            Number(
              product.price || 0
            );

          const quantity =
            Number(
              item.quantity || 0
            );

          return (
            total +
            price *
              quantity
          );
        },
        0
      );
    },
    [items, getProduct]
  );

  // ===================================================
  // DELIVERY
  // ===================================================

  const delivery =
    subtotal === 0
      ? 0
      : subtotal < 999
      ? 99
      : 0;

  // ===================================================
  // GRAND TOTAL
  // ===================================================

  const total =
    subtotal + delivery;

  // ===================================================
  // TOTAL ITEM COUNT
  // ===================================================

  const totalItems =
    useMemo(() => {
      return items.reduce(
        (
          total,
          item
        ) =>
          total +
          Number(
            item.quantity || 0
          ),
        0
      );
    }, [items]);

  // ===================================================
  // FORMAT CURRENCY
  // ===================================================

  const formatPrice = (
    value: number
  ) => {
    return `₹${Number(
      value || 0
    ).toLocaleString(
      "en-IN"
    )}`;
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <Layout>
        <div
          style={
            styles.loadingContainer
          }
        >
          <div
            style={
              styles.loadingIcon
            }
          >
            🛍️
          </div>

          <h2
            style={
              styles.loadingTitle
            }
          >
            Loading your cart...
          </h2>

          <p
            style={
              styles.loadingText
            }
          >
            Please wait while we
            fetch your shopping bag.
          </p>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // ERROR PAGE
  // ===================================================

  if (
    error &&
    items.length === 0
  ) {
    return (
      <Layout>
        <div
          style={
            styles.errorContainer
          }
        >
          <div
            style={
              styles.errorIcon
            }
          >
            ⚠️
          </div>

          <h2>
            Unable to load cart
          </h2>

          <p>
            {error}
          </p>

          <button
            type="button"
            onClick={
              loadCart
            }
            style={
              styles.primaryButton
            }
          >
            Try Again
          </button>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // EMPTY CART
  // ===================================================

  if (
    items.length === 0
  ) {
    return (
      <Layout>
        <div
          style={
            styles.pageHeader
          }
        >
          <div>
            <p
              style={
                styles.eyebrow
              }
            >
              YOUR BAG
            </p>

            <h1
              style={
                styles.heading
              }
            >
              Shopping Cart
            </h1>

            <p
              style={
                styles.subHeading
              }
            >
              0 items selected
              for you
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/products"
              )
            }
            style={
              styles.continueButton
            }
          >
            ← Continue Shopping
          </button>
        </div>

        <div
          style={
            styles.emptyCart
          }
        >
          <div
            style={
              styles.emptyIcon
            }
          >
            🛍️
          </div>

          <h2
            style={
              styles.emptyTitle
            }
          >
            Your cart is waiting
          </h2>

          <p
            style={
              styles.emptyText
            }
          >
            Discover something you
            love and make it yours.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/products"
              )
            }
            style={
              styles.primaryButton
            }
          >
            Explore Collection
          </button>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // CART PAGE
  // ===================================================

  return (
    <Layout>
      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div
        style={
          styles.pageHeader
        }
      >
        <div>
          <p
            style={
              styles.eyebrow
            }
          >
            YOUR BAG
          </p>

          <h1
            style={
              styles.heading
            }
          >
            Shopping Cart
          </h1>

          <p
            style={
              styles.subHeading
            }
          >
            {totalItems}{" "}
            {totalItems === 1
              ? "item"
              : "items"}{" "}
            selected for you
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate(
              "/products"
            )
          }
          style={
            styles.continueButton
          }
        >
          ← Continue Shopping
        </button>
      </div>

      {/* =================================================
          ERROR BANNER
      ================================================= */}

      {error && (
        <div
          style={
            styles.errorBanner
          }
        >
          <span>⚠️</span>

          <span>
            {error}
          </span>

          <button
            type="button"
            onClick={() =>
              setError("")
            }
            style={
              styles.closeError
            }
          >
            ×
          </button>
        </div>
      )}

      {/* =================================================
          MAIN CART
      ================================================= */}

      <div
        style={
          styles.cartLayout
        }
      >
        {/* =================================================
            CART ITEMS
        ================================================= */}

        <div
          style={
            styles.itemsContainer
          }
        >
          {items.map(
            (item) => {
              const product =
                getProduct(item);

              if (!product) {
                return (
                  <div
                    key={item.id}
                    style={
                      styles.invalidItem
                    }
                  >
                    <strong>
                      Product information
                      unavailable.
                    </strong>

                    <button
                      type="button"
                      onClick={() =>
                        handleRemove(
                          item.id
                        )
                      }
                      style={
                        styles.removeButton
                      }
                    >
                      Remove
                    </button>
                  </div>
                );
              }

              const isUpdating =
                updatingId ===
                item.id;

              const stock = item.variant?.inventory
                ? Math.max(0, Number(item.variant.inventory.quantity) - Number(item.variant.inventory.reservedQty))
                : product.stock;

              const reachedStock =
                stock !== undefined &&
                stock !== null &&
                item.quantity >= Number(stock);

              const unitPrice = item.variant?.pricePaise !== undefined
                ? Number(item.variant.pricePaise) / 100
                : Number(product.price || 0);

              const itemTotal = unitPrice * Number(item.quantity || 0);

              return (
                <div
                  key={item.id}
                  style={
                    styles.cartItem
                  }
                >
                  {/* IMAGE */}

                  <img
                    src={
                      product.imageUrl ||
                      "https://via.placeholder.com/180x190?text=Vastra"
                    }
                    alt={
                      product.name
                    }
                    style={
                      styles.productImage
                    }
                    onError={(
                      e
                    ) => {
                      e.currentTarget.src =
                        "https://via.placeholder.com/180x190?text=Vastra";
                    }}
                  />

                  {/* PRODUCT INFO */}

                  <div
                    style={
                      styles.productInfo
                    }
                  >
                    <p
                      style={
                        styles.brand
                      }
                    >
                      {product.brand ||
                        "VASTRA"}
                    </p>

                    <h2
                      style={
                        styles.productName
                      }
                    >
                      {product.name}
                    </h2>

                    {product.description && (
                      <p
                        style={
                          styles.description
                        }
                      >
                        {
                          product.description
                        }
                      </p>
                    )}

                    {item.variant && (
                      <p style={{ margin: "8px 0 0", fontSize: 13, color: "#6b625a" }}>
                        {item.variant.size ? `Size: ${item.variant.size}` : ""}
                        {item.variant.size && item.variant.color ? "  •  " : ""}
                        {item.variant.color ? `Color: ${item.variant.color}` : ""}
                      </p>
                    )}

                    <p
                      style={
                        styles.price
                      }
                    >
                      {formatPrice(unitPrice)}
                    </p>

                    {/* QUANTITY */}

                    <div
                      style={
                        styles.itemBottom
                      }
                    >
                      <div
                        style={
                          styles.quantityWrapper
                        }
                      >
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            decreaseQuantity(
                              item
                            )
                          }
                          disabled={
                            isUpdating ||
                            item.quantity <=
                              1
                          }
                          style={{
                            ...styles.quantityButton,
                            opacity:
                              isUpdating ||
                              item.quantity <=
                                1
                                ? 0.4
                                : 1,
                          }}
                        >
                          −
                        </button>

                        <div
                          style={
                            styles.quantityValue
                          }
                        >
                          {isUpdating
                            ? "..."
                            : item.quantity}
                        </div>

                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            increaseQuantity(
                              item
                            )
                          }
                          disabled={
                            isUpdating ||
                            reachedStock
                          }
                          style={{
                            ...styles.quantityButton,
                            opacity:
                              isUpdating ||
                              reachedStock
                                ? 0.4
                                : 1,
                          }}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleRemove(
                            item.id
                          )
                        }
                        disabled={
                          isUpdating
                        }
                        style={{
                          ...styles.removeButton,
                          opacity:
                            isUpdating
                              ? 0.5
                              : 1,
                        }}
                      >
                        Remove
                      </button>
                    </div>

                    {/* STOCK */}

                    {stock !==
                      undefined &&
                      stock !== null && (
                        <p
                          style={
                            reachedStock
                              ? styles.stockWarning
                              : styles.stockText
                          }
                        >
                          {reachedStock
                            ? `Maximum available: ${stock}`
                            : `${stock} available`}
                        </p>
                      )}
                  </div>

                  {/* ITEM TOTAL */}

                  <div
                    style={
                      styles.itemTotal
                    }
                  >
                    {formatPrice(
                      itemTotal
                    )}
                  </div>
                </div>
              );
            }
          )}
        </div>

        {/* =================================================
            ORDER SUMMARY
        ================================================= */}

        <aside
          style={
            styles.summary
          }
        >
          <p
            style={
              styles.summaryEyebrow
            }
          >
            ORDER SUMMARY
          </p>

          <h2
            style={
              styles.summaryTitle
            }
          >
            Your purchase
          </h2>

          <div
            style={
              styles.summaryRow
            }
          >
            <span>
              Subtotal
            </span>

            <span>
              {formatPrice(
                subtotal
              )}
            </span>
          </div>

          <div
            style={
              styles.summaryRow
            }
          >
            <span>
              Delivery
            </span>

            <span
              style={
                delivery === 0
                  ? styles.freeDelivery
                  : undefined
              }
            >
              {delivery === 0
                ? "FREE"
                : formatPrice(
                    delivery
                  )}
            </span>
          </div>

          {/* FREE DELIVERY MESSAGE */}

          {subtotal > 0 &&
            subtotal < 999 && (
              <div
                style={
                  styles.deliveryMessage
                }
              >
                Add{" "}
                {formatPrice(
                  999 -
                    subtotal
                )}{" "}
                more for FREE
                delivery.
              </div>
            )}

          <div
            style={
              styles.divider
            }
          />

          <div
            style={{
              ...styles.summaryRow,
              ...styles.totalRow,
            }}
          >
            <strong>
              Total
            </strong>

            <strong>
              {formatPrice(
                total
              )}
            </strong>
          </div>

          {/* CHECKOUT */}

          <button
            type="button"
            onClick={() =>
              navigate(
                "/checkout"
              )
            }
            disabled={
              updatingId !== null
            }
            style={{
              ...styles.checkoutButton,
              opacity:
                updatingId !==
                null
                  ? 0.6
                  : 1,
            }}
          >
            Proceed to Checkout →
          </button>

          <p
            style={
              styles.secureText
            }
          >
            🔒 Secure checkout ·
            Safe payments
          </p>
        </aside>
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
  pageHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "20px",
    marginBottom: "30px",
    flexWrap: "wrap",
  },

  eyebrow: {
    margin: 0,
    fontSize: "11px",
    letterSpacing: "2px",
    fontWeight: 800,
    color: "#159765",
  },

  heading: {
    margin:
      "8px 0 5px",
    fontSize: "42px",
    lineHeight: 1.1,
    color: "#18221e",
    fontWeight: 800,
  },

  subHeading: {
    margin: 0,
    color: "#7a827e",
    fontSize: "15px",
  },

  continueButton: {
    border:
      "1px solid #d8dedb",
    background: "#ffffff",
    color: "#36433d",
    padding:
      "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 600,
  },

  errorBanner: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "20px",
    padding: "13px 16px",
    borderRadius: "10px",
    background: "#fff1f2",
    border:
      "1px solid #fecdd3",
    color: "#be123c",
    fontSize: "14px",
    fontWeight: 600,
  },

  closeError: {
    marginLeft: "auto",
    border: "none",
    background: "transparent",
    color: "#be123c",
    fontSize: "20px",
    cursor: "pointer",
  },

  cartLayout: {
    display: "grid",
    gridTemplateColumns:
      "minmax(0, 1fr) 350px",
    gap: "30px",
    alignItems: "start",
  },

  itemsContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  cartItem: {
    position: "relative",
    display: "flex",
    gap: "22px",
    padding: "20px",
    background: "#ffffff",
    border:
      "1px solid #e8ecea",
    borderRadius: "14px",
    boxShadow:
      "0 5px 20px rgba(0,0,0,0.04)",
  },

  productImage: {
    width: "170px",
    height: "190px",
    objectFit: "cover",
    borderRadius: "10px",
    background: "#f4f6f5",
    flexShrink: 0,
  },

  productInfo: {
    flex: 1,
    minWidth: 0,
  },

  brand: {
    margin:
      "3px 0 6px",
    color: "#159765",
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "1.5px",
  },

  productName: {
    margin:
      "0 0 7px",
    fontSize: "22px",
    color: "#1f2925",
  },

  description: {
    margin:
      "0 0 10px",
    color: "#7a827e",
    fontSize: "14px",
    lineHeight: 1.5,
  },

  price: {
    margin:
      "8px 0 18px",
    fontSize: "19px",
    fontWeight: 700,
    color: "#18221e",
  },

  itemBottom: {
    display: "flex",
    alignItems: "center",
    gap: "18px",
    flexWrap: "wrap",
  },

  quantityWrapper: {
    display: "flex",
    alignItems: "center",
    border:
      "1px solid #d8dedb",
    borderRadius: "7px",
    overflow: "hidden",
    background: "#ffffff",
  },

  quantityButton: {
    width: "38px",
    height: "36px",
    border: "none",
    background: "#f6f8f7",
    cursor: "pointer",
    fontSize: "19px",
    color: "#26342e",
  },

  quantityValue: {
    minWidth: "42px",
    height: "36px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    color: "#26342e",
  },

  removeButton: {
    border: "none",
    background: "transparent",
    color: "#c83c3c",
    cursor: "pointer",
    fontWeight: 600,
    padding: "5px 0",
  },

  stockText: {
    margin:
      "10px 0 0",
    fontSize: "12px",
    color: "#7a827e",
  },

  stockWarning: {
    margin:
      "10px 0 0",
    fontSize: "12px",
    color: "#c57a00",
    fontWeight: 600,
  },

  itemTotal: {
    fontSize: "18px",
    fontWeight: 700,
    color: "#18221e",
    whiteSpace: "nowrap",
    marginLeft: "auto",
  },

  summary: {
    background:
      "linear-gradient(145deg, #f5faf7, #ffffff)",
    border:
      "1px solid #dce8e1",
    borderRadius: "16px",
    padding: "28px",
    position: "sticky",
    top: "20px",
  },

  summaryEyebrow: {
    margin: 0,
    fontSize: "11px",
    letterSpacing: "2px",
    fontWeight: 800,
    color: "#159765",
  },

  summaryTitle: {
    margin:
      "8px 0 25px",
    fontSize: "24px",
    color: "#18221e",
  },

  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "20px",
    marginBottom: "16px",
    color: "#66706b",
    fontSize: "15px",
  },

  freeDelivery: {
    color: "#159765",
    fontWeight: 700,
  },

  deliveryMessage: {
    padding: "10px 12px",
    margin:
      "5px 0 18px",
    borderRadius: "8px",
    background: "#eef9f3",
    color: "#159765",
    fontSize: "12px",
    lineHeight: 1.5,
  },

  divider: {
    height: "1px",
    background: "#dce4df",
    margin:
      "22px 0",
  },

  totalRow: {
    fontSize: "20px",
    color: "#18221e",
  },

  checkoutButton: {
    width: "100%",
    border: "none",
    borderRadius: "9px",
    padding: "16px",
    background: "#159765",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 800,
    cursor: "pointer",
    marginTop: "15px",
  },

  secureText: {
    textAlign: "center",
    color: "#7b847f",
    fontSize: "12px",
    margin:
      "15px 0 0",
  },

  emptyCart: {
    minHeight: "470px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    borderTop:
      "1px solid #edf0ee",
  },

  emptyIcon: {
    width: "75px",
    height: "75px",
    borderRadius: "50%",
    background: "#f1f8f4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "32px",
    marginBottom: "25px",
  },

  emptyTitle: {
    fontSize: "24px",
    color: "#1e2824",
    margin:
      "0 0 10px",
  },

  emptyText: {
    color: "#7b837f",
    marginBottom: "25px",
  },

  primaryButton: {
    border: "none",
    borderRadius: "9px",
    padding:
      "14px 25px",
    background: "#159765",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
  },

  loadingContainer: {
    minHeight: "500px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    color: "#66706b",
  },

  loadingIcon: {
    fontSize: "45px",
    marginBottom: "15px",
  },

  loadingTitle: {
    margin:
      "0 0 8px",
    color: "#26342e",
  },

  loadingText: {
    margin: 0,
    color: "#7a827e",
  },

  errorContainer: {
    minHeight: "500px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    color: "#66706b",
  },

  errorIcon: {
    fontSize: "45px",
    marginBottom: "10px",
  },

  invalidItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px",
    background: "#fff5f5",
    color: "#c33",
    borderRadius: "10px",
  },
};

export default Cart;