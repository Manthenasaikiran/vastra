import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import Layout from "../components/Layout";

import {
  getOrders,
  cancelOrder,
} from "../api";

// =====================================================
// TYPES
// =====================================================

interface OrderItem {
  id?: number;
  productId?: number;
  quantity?: number;
  price?: number;

  product?: {
    id?: number;
    name?: string;
    brand?: string;
    imageUrl?: string;
    price?: number;
  };

  name?: string;
  imageUrl?: string;
}

interface Order {
  id?: number;
  orderId?: string | number;
  userId?: number | string;

  total?: number;
  totalAmount?: number;
  amount?: number;
  subtotal?: number;

  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus?: string;
  status?: string;

  createdAt?: string;
  updatedAt?: string;

  items?: OrderItem[];
  orderItems?: OrderItem[];
  orderNumber?: string;
  payment?: { status?: string; razorpayPaymentId?: string | null; razorpayOrderId?: string; amount?: number };

  shippingAddress?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    postalCode?: string;
  };

  paymentId?: string;
}

// =====================================================
// COMPONENT
// =====================================================

const Orders: React.FC = () => {
  const navigate = useNavigate();

  const [orders, setOrders] =
    useState<Order[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [activeFilter, setActiveFilter] =
    useState("All");

  const [cancellingId, setCancellingId] =
    useState<number | null>(null);

  // =====================================================
  // LOAD ORDERS
  // =====================================================

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response =
        await getOrders();

      console.log(
        "ORDERS API RESPONSE:",
        response.data
      );

      const data =
        response.data;

      let orderList: Order[] = [];

      if (Array.isArray(data)) {
        orderList = data;
      } else if (
        Array.isArray(data?.orders)
      ) {
        orderList = data.orders;
      } else if (
        Array.isArray(data?.data)
      ) {
        orderList = data.data;
      } else if (
        Array.isArray(data?.items)
      ) {
        orderList = data.items;
      }

      setOrders(orderList);
    } catch (err: any) {
      console.error(
        "LOAD ORDERS ERROR:",
        err
      );

      if (
        err?.response?.status === 401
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
            from: "/orders",
          },
        });

        return;
      }

      setError(
        err?.response?.data?.message ||
          "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {
    loadOrders();
    // loadOrders is intentionally defined in this component and uses stable API helpers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =====================================================
  // ORDER NUMBER
  // =====================================================

  const getOrderNumber = (
    order: Order,
    index: number
  ) => {
    return (
      order.orderNumber ||
      order.orderId ||
      order.id ||
      `VS-${String(index + 1).padStart(4, "0")}`
    );
  };

  // =====================================================
  // TOTAL
  // =====================================================

  const getTotal = (
    order: Order
  ): number => {
    return Number(
      order.total ??
        order.totalAmount ??
        order.amount ??
        order.subtotal ??
        0
    );
  };

  // =====================================================
  // STATUS
  // =====================================================

  const getStatus = (
    order: Order
  ): string => {
    return String(
      order.orderStatus ||
        order.status ||
        "PENDING"
    ).toUpperCase();
  };

  // =====================================================
  // PAYMENT STATUS
  // =====================================================

  const getPaymentStatus = (
    order: Order
  ): string => {
    if (order.paymentStatus) {
      return String(order.paymentStatus).toUpperCase();
    }

    if (order.payment?.status) {
      return String(order.payment.status).toUpperCase();
    }

    if (
      order.paymentMethod
        ?.toLowerCase()
        .includes("cod")
    ) {
      return "COD";
    }

    return "PENDING";
  };

  // =====================================================
  // PAYMENT METHOD
  // =====================================================

  const getPaymentMethod = (
    order: Order
  ): string => {
    if (!order.paymentMethod) {
      return "Payment";
    }

    return order.paymentMethod
      .toString()
      .replace(
        /_/g,
        " "
      )
      .replace(
        /\b\w/g,
        (letter) =>
          letter.toUpperCase()
      );
  };

  // =====================================================
  // DATE
  // =====================================================

  const getDate = (
    order: Order
  ): string => {
    if (!order.createdAt) {
      return "Recently";
    }

    const date =
      new Date(
        order.createdAt
      );

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "Recently";
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // =====================================================
  // ITEM COUNT
  // =====================================================

  const getItemCount = (
    order: Order
  ): number => {
    const items = order.orderItems || order.items || [];
    if (!items.length) return 0;

    return items.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.quantity || 1
        ),
      0
    );
  };

  // =====================================================
  // STATUS CLASS
  // =====================================================

  const getStatusClass = (
    status: string
  ) => {
    const normalized =
      status.toLowerCase();

    if (
      normalized.includes(
        "deliver"
      ) ||
      normalized.includes(
        "complete"
      )
    ) {
      return "delivered";
    }

    if (
      normalized.includes(
        "cancel"
      ) ||
      normalized.includes(
        "fail"
      )
    ) {
      return "cancelled";
    }

    if (
      normalized.includes(
        "ship"
      ) ||
      normalized.includes(
        "transit"
      )
    ) {
      return "shipped";
    }

    if (
      normalized.includes(
        "process"
      ) ||
      normalized.includes(
        "confirm"
      )
    ) {
      return "processing";
    }

    return "pending";
  };

  // =====================================================
  // FIRST IMAGE
  // =====================================================

  const getFirstImage = (
    order: Order
  ) => {
    const item =
      (order.orderItems || order.items)?.[0];

    return (
      item?.product?.imageUrl ||
      item?.imageUrl ||
      "https://via.placeholder.com/300x350?text=VASTRA"
    );
  };

  // =====================================================
  // CAN CANCEL?
  // =====================================================

  const canCancelOrder = (
    status: string
  ): boolean => {
    const value =
      status.toLowerCase();

    return (
      value === "pending" ||
      value === "confirmed" ||
      value === "processing"
    );
  };

  // =====================================================
  // CANCEL ORDER
  // =====================================================

  const handleCancelOrder = async (
    order: Order
  ) => {
    if (!order.id) {
      setError(
        "Unable to cancel this order because the order ID is missing."
      );

      return;
    }

    const status =
      getStatus(order);

    if (
      !canCancelOrder(
        status
      )
    ) {
      setError(
        "This order can no longer be cancelled."
      );

      return;
    }

    const confirmed =
      window.confirm(
        `Cancel Order #${order.id}?\n\nThis action will mark your order as CANCELLED.`
      );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingId(
        order.id
      );

      setError("");

      console.log(
        "CANCELLING ORDER:",
        order.id
      );

      await cancelOrder(
        order.id
      );

      console.log(
        "ORDER CANCELLED:",
        order.id
      );

      // =================================================
      // UPDATE UI IMMEDIATELY
      // =================================================

      setOrders(
        (previousOrders) =>
          previousOrders.map(
            (item) => {
              if (
                item.id ===
                order.id
              ) {
                return {
                  ...item,
                  status:
                    "CANCELLED",
                  orderStatus:
                    "CANCELLED",
                };
              }

              return item;
            }
          )
      );

    } catch (err: any) {
      console.error(
        "CANCEL ORDER ERROR:",
        err
      );

      setError(
        err?.response
          ?.data?.message ||
          "Unable to cancel the order. Please try again."
      );
    } finally {
      setCancellingId(
        null
      );
    }
  };

  // =====================================================
  // FILTER
  // =====================================================

  const filteredOrders =
    useMemo(() => {
      if (
        activeFilter ===
        "All"
      ) {
        return orders;
      }

      return orders.filter(
        (order) => {
          const status =
            getStatus(
              order
            ).toLowerCase();

          if (
            activeFilter ===
            "Delivered"
          ) {
            return (
              status.includes(
                "deliver"
              ) ||
              status.includes(
                "complete"
              )
            );
          }

          if (
            activeFilter ===
            "Processing"
          ) {
            return (
              status.includes(
                "pending"
              ) ||
              status.includes(
                "process"
              ) ||
              status.includes(
                "confirm"
              )
            );
          }

          if (
            activeFilter ===
            "Shipped"
          ) {
            return (
              status.includes(
                "ship"
              ) ||
              status.includes(
                "transit"
              )
            );
          }

          if (
            activeFilter ===
            "Cancelled"
          ) {
            return (
              status.includes(
                "cancel"
              ) ||
              status.includes(
                "fail"
              )
            );
          }

          return true;
        }
      );
    }, [
      orders,
      activeFilter,
    ]);

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalSpent =
    orders.reduce(
      (
        total,
        order
      ) =>
        total +
        getTotal(order),
      0
    );

  const deliveredCount =
    orders.filter(
      (order) => {
        const status =
          getStatus(
            order
          ).toLowerCase();

        return (
          status.includes(
            "deliver"
          ) ||
          status.includes(
            "complete"
          )
        );
      }
    ).length;

  const activeOrders =
    orders.filter(
      (order) => {
        const status =
          getStatus(
            order
          ).toLowerCase();

        return !(
          status.includes(
            "deliver"
          ) ||
          status.includes(
            "complete"
          ) ||
          status.includes(
            "cancel"
          )
        );
      }
    ).length;

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <Layout>
        <div style={styles.loadingPage}>
          <div style={styles.loadingLogo}>
            V
          </div>

          <div style={styles.loadingLine} />

          <h2>
            Preparing your orders
          </h2>

          <p>
            Bringing your Vastra
            experience together...
          </p>
        </div>
      </Layout>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (error && orders.length === 0) {
    return (
      <Layout>
        <div style={styles.errorPage}>
          <div style={styles.errorIcon}>
            !
          </div>

          <h2>
            We couldn't load your orders
          </h2>

          <p>
            {error}
          </p>

          <button
            onClick={loadOrders}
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

  // =====================================================
  // EMPTY
  // =====================================================

  if (orders.length === 0) {
    return (
      <Layout>
        <div style={styles.emptyPage}>
          <div style={styles.emptyCircle}>
            ♡
          </div>

          <p style={styles.eyebrow}>
            YOUR VASTRA JOURNEY
          </p>

          <h1 style={styles.emptyTitle}>
            Your wardrobe
            <br />
            starts here.
          </h1>

          <p style={styles.emptyDescription}>
            Discover carefully selected
            fashion made to become part
            of your everyday story.
          </p>

          <button
            onClick={() =>
              navigate(
                "/products"
              )
            }
            style={
              styles.primaryButton
            }
          >
            Explore Collection →
          </button>
        </div>
      </Layout>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <Layout>
      <div style={styles.page}>

        {/* ERROR NOTIFICATION */}

        <div style={{display:"flex",gap:10,marginBottom:18,flexWrap:"wrap"}}><button type="button" onClick={()=>navigate("/notifications")} style={{border:"1px solid #ddd",background:"#fff",borderRadius:999,padding:"10px 16px",cursor:"pointer"}}>Notifications</button><button type="button" onClick={()=>navigate("/returns")} style={{border:"1px solid #ddd",background:"#fff",borderRadius:999,padding:"10px 16px",cursor:"pointer"}}>Returns & refunds</button></div>

      {error && (
          <div
            style={
              styles.errorNotification
            }
          >
            <span>⚠</span>

            <span>
              {error}
            </span>

            <button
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

        {/* HERO */}

        <section style={styles.hero}>
          <div>
            <p style={styles.eyebrow}>
              VASTRA / MY ACCOUNT
            </p>

            <h1 style={styles.heading}>
              My Orders
            </h1>

            <p style={styles.heroText}>
              Every order is a piece of
              your personal style.
            </p>
          </div>

          <button
            onClick={() =>
              navigate(
                "/products"
              )
            }
            style={
              styles.shopButton
            }
          >
            Continue Shopping →
          </button>
        </section>

        {/* STATS */}

        <section style={styles.statsGrid}>
          <div style={styles.statCard}>
            <span style={styles.statIcon}>
              ◇
            </span>

            <div>
              <p style={styles.statLabel}>
                TOTAL ORDERS
              </p>

              <h3 style={styles.statValue}>
                {orders.length}
              </h3>
            </div>
          </div>

          <div style={styles.statCard}>
            <span style={styles.statIcon}>
              ✓
            </span>

            <div>
              <p style={styles.statLabel}>
                DELIVERED
              </p>

              <h3 style={styles.statValue}>
                {deliveredCount}
              </h3>
            </div>
          </div>

          <div style={styles.statCard}>
            <span style={styles.statIcon}>
              ◷
            </span>

            <div>
              <p style={styles.statLabel}>
                ACTIVE ORDERS
              </p>

              <h3 style={styles.statValue}>
                {activeOrders}
              </h3>
            </div>
          </div>

          <div style={styles.statCard}>
            <span style={styles.statIcon}>
              ₹
            </span>

            <div>
              <p style={styles.statLabel}>
                TOTAL SPEND
              </p>

              <h3 style={styles.statValue}>
                ₹
                {totalSpent.toLocaleString(
                  "en-IN"
                )}
              </h3>
            </div>
          </div>
        </section>

        {/* FILTER */}

        <section style={styles.toolbar}>
          <div>
            <p style={styles.sectionEyebrow}>
              ORDER HISTORY
            </p>

            <h2 style={styles.sectionTitle}>
              Your purchases
            </h2>
          </div>

          <div style={styles.filters}>
            {[
              "All",
              "Processing",
              "Shipped",
              "Delivered",
              "Cancelled",
            ].map(
              (filter) => (
                <button
                  key={filter}
                  onClick={() =>
                    setActiveFilter(
                      filter
                    )
                  }
                  style={{
                    ...styles.filterButton,
                    ...(activeFilter ===
                    filter
                      ? styles.activeFilter
                      : {}),
                  }}
                >
                  {filter}
                </button>
              )
            )}
          </div>
        </section>

        {/* ORDERS */}

        <section style={styles.ordersList}>
          {filteredOrders.length ===
          0 ? (
            <div style={styles.noResults}>
              <div style={styles.noResultsIcon}>
                ◇
              </div>

              <h3>
                No orders in this category
              </h3>

              <p>
                Try another filter.
              </p>
            </div>
          ) : (
            filteredOrders.map(
              (
                order,
                index
              ) => {
                const status =
                  getStatus(
                    order
                  );

                const paymentStatus =
                  getPaymentStatus(
                    order
                  );

                const statusClass =
                  getStatusClass(
                    status
                  );

                const isCancelling =
                  cancellingId ===
                  order.id;

                const cancellable =
                  canCancelOrder(
                    status
                  );

                return (
                  <article
                    key={
                      order.id ||
                      order.orderId ||
                      index
                    }
                    style={
                      styles.orderCard
                    }
                  >
                    {/* HEADER */}

                    <div
                      style={
                        styles.orderHeader
                      }
                    >
                      <div>
                        <div
                          style={
                            styles.orderNumberRow
                          }
                        >
                          <span
                            style={
                              styles.packageIcon
                            }
                          >
                            □
                          </span>

                          <span
                            style={
                              styles.orderNumber
                            }
                          >
                            ORDER #
                            {getOrderNumber(
                              order,
                              index
                            )}
                          </span>

                          <span
                            style={{
                              ...styles.statusBadge,
                              ...getStatusStyle(
                                statusClass
                              ),
                            }}
                          >
                            <span
                              style={
                                styles.statusDot
                              }
                            />

                            {status}
                          </span>
                        </div>

                        <p
                          style={
                            styles.orderDate
                          }
                        >
                          Placed on{" "}
                          {getDate(
                            order
                          )}
                        </p>
                      </div>

                      <div
                        style={
                          styles.orderTotalTop
                        }
                      >
                        <span
                          style={
                            styles.totalLabel
                          }
                        >
                          TOTAL
                        </span>

                        <strong>
                          ₹
                          {getTotal(
                            order
                          ).toLocaleString(
                            "en-IN"
                          )}
                        </strong>
                      </div>
                    </div>

                    {/* PRODUCT */}

                    <div
                      style={
                        styles.orderMain
                      }
                    >
                      <div
                        style={
                          styles.productPreview
                        }
                      >
                        <img
                          src={
                            getFirstImage(
                              order
                            )
                          }
                          alt="Order"
                          style={
                            styles.productImage
                          }
                        />

                        <div
                          style={
                            styles.productOverlay
                          }
                        >
                          {getItemCount(
                            order
                          )}{" "}
                          {getItemCount(
                            order
                          ) === 1
                            ? "ITEM"
                            : "ITEMS"}
                        </div>
                      </div>

                      <div
                        style={
                          styles.orderDetails
                        }
                      >
                        <p
                          style={
                            styles.orderEyebrow
                          }
                        >
                          YOUR VASTRA ORDER
                        </p>

                        <h2
                          style={
                            styles.orderTitle
                          }
                        >
                          {(order.orderItems || order.items) &&
                          (order.orderItems || order.items)!.length > 0
                            ? (order.orderItems || order.items)![0]?.product?.name ||
                              (order.orderItems || order.items)![0]?.name ||
                              "Fashion Collection"
                            : "Fashion Collection"}
                        </h2>

                        <p
                          style={
                            styles.orderDescription
                          }
                        >
                          {getItemCount(
                            order
                          )}{" "}
                          {getItemCount(
                            order
                          ) === 1
                            ? "item"
                            : "items"}{" "}
                          selected for you
                        </p>

                        <div
                          style={
                            styles.paymentGrid
                          }
                        >
                          <div
                            style={
                              styles.paymentItem
                            }
                          >
                            <span>
                              PAYMENT
                            </span>

                            <strong>
                              {getPaymentMethod(
                                order
                              )}
                            </strong>
                          </div>

                          <div
                            style={
                              styles.paymentItem
                            }
                          >
                            <span>
                              PAYMENT STATUS
                            </span>

                            <strong
                              style={
                                paymentStatus
                                  .toLowerCase()
                                  .includes(
                                    "paid"
                                  )
                                  ? {
                                      color:
                                        "#16805a",
                                    }
                                  : undefined
                              }
                            >
                              {paymentStatus}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* PROGRESS */}

                    <div
                      style={
                        styles.trackingBox
                      }
                    >
                      <div
                        style={
                          styles.trackingHeader
                        }
                      >
                        <span>
                          ORDER PROGRESS
                        </span>

                        <strong>
                          {getTrackingMessage(
                            status
                          )}
                        </strong>
                      </div>

                      <div
                        style={
                          styles.progressTrack
                        }
                      >
                        <div
                          style={{
                            ...styles.progressFill,

                            width:
                              getProgressWidth(
                                status
                              ),

                            background:
                              statusClass ===
                              "cancelled"
                                ? "#c53d3d"
                                : "#159765",
                          }}
                        />
                      </div>

                      <div
                        style={
                          styles.progressLabels
                        }
                      >
                        <span>
                          Confirmed
                        </span>

                        <span>
                          Processing
                        </span>

                        <span>
                          Shipped
                        </span>

                        <span>
                          Delivered
                        </span>
                      </div>
                    </div>

                    {/* FOOTER */}

                    <div
                      style={
                        styles.orderFooter
                      }
                    >
                      <div
                        style={
                          styles.secureOrder
                        }
                      >
                        <span>
                          ◉
                        </span>

                        Secure Vastra purchase
                      </div>

                      <div
                        style={
                          styles.orderActions
                        }
                      >
                        {/* VIEW DETAILS */}

                        <button
                          onClick={() =>
                            navigate(
                              `/orders/${order.id}`
                            )
                          }
                          style={
                            styles.outlineButton
                          }
                        >
                          View Details
                        </button>

                        {/* TRACK ORDER */}

                        {order.id && (
                          <button
                            onClick={() => navigate(`/orders/${order.id}/tracking`)}
                            style={styles.outlineButton}
                          >
                            Track Order
                          </button>
                        )}

                        {/* CANCEL */}

                        {cancellable && (
                          <button
                            onClick={() =>
                              handleCancelOrder(
                                order
                              )
                            }
                            disabled={
                              isCancelling
                            }
                            style={{
                              ...styles.cancelButton,

                              opacity:
                                isCancelling
                                  ? 0.65
                                  : 1,

                              cursor:
                                isCancelling
                                  ? "not-allowed"
                                  : "pointer",
                            }}
                          >
                            {isCancelling
                              ? "Cancelling..."
                              : "Cancel Order"}
                          </button>
                        )}

                        {/* SHOP MORE */}

                        <button
                          onClick={() =>
                            navigate(
                              "/products"
                            )
                          }
                          style={
                            styles.darkButton
                          }
                        >
                          Shop More
                        </button>
                      </div>
                    </div>
                  </article>
                );
              }
            )
          )}
        </section>

        {/* BRAND BANNER */}

        <section style={styles.brandBanner}>
          <div>
            <p
              style={
                styles.bannerEyebrow
              }
            >
              THE VASTRA PROMISE
            </p>

            <h2
              style={
                styles.bannerTitle
              }
            >
              Designed for your
              <br />
              next chapter.
            </h2>
          </div>

          <p
            style={
              styles.bannerText
            }
          >
            Thoughtful fashion,
            elevated quality and
            an experience designed
            around you.
          </p>

          <button
            onClick={() =>
              navigate(
                "/products"
              )
            }
            style={
              styles.bannerButton
            }
          >
            Discover Vastra →
          </button>
        </section>
      </div>
    </Layout>
  );
};

// =====================================================
// STATUS STYLE
// =====================================================

const getStatusStyle = (
  status: string
): React.CSSProperties => {
  if (
    status === "delivered"
  ) {
    return {
      background: "#eaf8f1",
      color: "#16805a",
    };
  }

  if (
    status === "cancelled"
  ) {
    return {
      background: "#fff0f0",
      color: "#c53d3d",
    };
  }

  if (
    status === "shipped"
  ) {
    return {
      background: "#edf4ff",
      color: "#3469a8",
    };
  }

  if (
    status === "processing"
  ) {
    return {
      background: "#fff7e8",
      color: "#a66a16",
    };
  }

  return {
    background: "#f3f4f2",
    color: "#69736e",
  };
};

// =====================================================
// PROGRESS
// =====================================================

const getProgressWidth = (
  status: string
): string => {
  const value =
    status.toLowerCase();

  if (
    value.includes(
      "deliver"
    ) ||
    value.includes(
      "complete"
    )
  ) {
    return "100%";
  }

  if (
    value.includes(
      "ship"
    ) ||
    value.includes(
      "transit"
    )
  ) {
    return "72%";
  }

  if (
    value.includes(
      "process"
    ) ||
    value.includes(
      "confirm"
    )
  ) {
    return "45%";
  }

  if (
    value.includes(
      "cancel"
    )
  ) {
    return "100%";
  }

  return "20%";
};

// =====================================================
// TRACKING MESSAGE
// =====================================================

const getTrackingMessage = (
  status: string
): string => {
  const value =
    status.toLowerCase();

  if (
    value.includes(
      "deliver"
    ) ||
    value.includes(
      "complete"
    )
  ) {
    return "Delivered successfully";
  }

  if (
    value.includes(
      "ship"
    ) ||
    value.includes(
      "transit"
    )
  ) {
    return "On the way to you";
  }

  if (
    value.includes(
      "process"
    ) ||
    value.includes(
      "confirm"
    )
  ) {
    return "We're preparing your order";
  }

  if (
    value.includes(
      "cancel"
    )
  ) {
    return "Order cancelled";
  }

  return "Order received";
};

// =====================================================
// STYLES
// =====================================================

const styles: {
  [key: string]: React.CSSProperties;
} = {
  page: {
    maxWidth: "1250px",
    margin: "0 auto",
    padding: "35px 20px 80px",
    color: "#18221e",
  },

  errorNotification: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "13px 16px",
    marginBottom: "20px",
    borderRadius: "10px",
    background: "#fff1f1",
    border: "1px solid #ffd4d4",
    color: "#c53d3d",
    fontSize: "13px",
    fontWeight: 600,
  },

  closeError: {
    marginLeft: "auto",
    border: "none",
    background: "transparent",
    color: "#c53d3d",
    fontSize: "20px",
    cursor: "pointer",
  },

  hero: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "30px",
    padding: "20px 0 45px",
    borderBottom:
      "1px solid #e8ece9",
    flexWrap: "wrap",
  },

  eyebrow: {
    margin: 0,
    color: "#159765",
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "2.5px",
  },

  heading: {
    margin: "10px 0 8px",
    fontSize: "52px",
    lineHeight: 1,
    fontWeight: 800,
    letterSpacing: "-2px",
  },

  heroText: {
    margin: 0,
    color: "#78817d",
    fontSize: "16px",
  },

  shopButton: {
    border: "1px solid #d8dfdb",
    background: "#fff",
    color: "#24302a",
    padding: "14px 22px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: "14px",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(4, 1fr)",
    gap: "15px",
    margin: "25px 0 50px",
  },

  statCard: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    padding: "20px",
    border: "1px solid #e7ece9",
    borderRadius: "12px",
    background: "#fff",
    boxShadow:
      "0 5px 25px rgba(24,34,30,0.035)",
  },

  statIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    background: "#eef8f3",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
    fontWeight: 700,
  },

  statLabel: {
    margin: "0 0 5px",
    fontSize: "9px",
    letterSpacing: "1.5px",
    fontWeight: 800,
    color: "#89918d",
  },

  statValue: {
    margin: 0,
    fontSize: "23px",
    color: "#18221e",
  },

  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "20px",
    marginBottom: "22px",
    flexWrap: "wrap",
  },

  sectionEyebrow: {
    margin: "0 0 6px",
    color: "#159765",
    fontSize: "10px",
    fontWeight: 800,
    letterSpacing: "2px",
  },

  sectionTitle: {
    margin: 0,
    fontSize: "28px",
    letterSpacing: "-0.5px",
  },

  filters: {
    display: "flex",
    gap: "7px",
    flexWrap: "wrap",
  },

  filterButton: {
    border: "1px solid #e0e5e2",
    background: "#fff",
    color: "#68726d",
    padding: "9px 14px",
    borderRadius: "20px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: 600,
  },

  activeFilter: {
    background: "#18221e",
    color: "#fff",
    borderColor: "#18221e",
  },

  ordersList: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  orderCard: {
    background: "#fff",
    border: "1px solid #e5ebe7",
    borderRadius: "16px",
    overflow: "hidden",
    boxShadow:
      "0 8px 35px rgba(24,34,30,0.045)",
  },

  orderHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 24px",
    borderBottom:
      "1px solid #edf0ee",
    gap: "20px",
    flexWrap: "wrap",
  },

  orderNumberRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },

  packageIcon: {
    width: "30px",
    height: "30px",
    borderRadius: "7px",
    background: "#f1f7f4",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
  },

  orderNumber: {
    fontSize: "13px",
    fontWeight: 800,
    letterSpacing: "0.5px",
  },

  statusBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 10px",
    borderRadius: "20px",
    fontSize: "9px",
    fontWeight: 800,
    letterSpacing: "0.8px",
  },

  statusDot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "currentColor",
  },

  orderDate: {
    margin: "8px 0 0 40px",
    color: "#8a928e",
    fontSize: "12px",
  },

  orderTotalTop: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "3px",
  },

  totalLabel: {
    fontSize: "9px",
    color: "#939b97",
    letterSpacing: "1.5px",
  },

  orderMain: {
    display: "flex",
    gap: "25px",
    padding: "24px",
  },

  productPreview: {
    position: "relative",
    width: "145px",
    minWidth: "145px",
    height: "165px",
    borderRadius: "10px",
    overflow: "hidden",
    background: "#f4f6f5",
  },

  productImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },

  productOverlay: {
    position: "absolute",
    bottom: "8px",
    left: "8px",
    background:
      "rgba(24,34,30,0.82)",
    color: "#fff",
    padding: "6px 9px",
    borderRadius: "5px",
    fontSize: "8px",
    fontWeight: 800,
    letterSpacing: "1px",
  },

  orderDetails: {
    flex: 1,
    minWidth: 0,
  },

  orderEyebrow: {
    margin: "3px 0 7px",
    color: "#159765",
    fontSize: "9px",
    fontWeight: 800,
    letterSpacing: "2px",
  },

  orderTitle: {
    margin: "0 0 5px",
    fontSize: "23px",
    color: "#18221e",
  },

  orderDescription: {
    margin: "0 0 25px",
    color: "#7d8581",
    fontSize: "13px",
  },

  paymentGrid: {
    display: "flex",
    gap: "50px",
    flexWrap: "wrap",
  },

  paymentItem: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },

  paymentGridItem: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },

  trackingBox: {
    margin: "0 24px",
    padding: "17px 18px",
    background: "#f8faf9",
    borderRadius: "10px",
  },

  trackingHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "15px",
    fontSize: "10px",
    color: "#89928d",
    letterSpacing: "1px",
    fontWeight: 700,
    marginBottom: "13px",
  },

  progressTrack: {
    height: "5px",
    borderRadius: "10px",
    background: "#e0e6e2",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: "10px",
    transition:
      "width 0.4s ease",
  },

  progressLabels: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "8px",
    color: "#909894",
    fontSize: "9px",
  },

  orderFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    padding: "18px 24px",
    marginTop: "18px",
    borderTop:
      "1px solid #edf0ee",
    flexWrap: "wrap",
  },

  secureOrder: {
    color: "#7d8782",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    gap: "7px",
  },

  orderActions: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },

  outlineButton: {
    border: "1px solid #d8dfdb",
    background: "#fff",
    color: "#35413b",
    borderRadius: "7px",
    padding: "10px 15px",
    cursor: "pointer",
    fontSize: "11px",
    fontWeight: 700,
  },

  cancelButton: {
    border:
      "1px solid #e7b8b8",
    background: "#fff7f7",
    color: "#c53d3d",
    borderRadius: "7px",
    padding: "10px 15px",
    cursor: "pointer",
    fontSize: "11px",
    fontWeight: 800,
  },

  darkButton: {
    border: "none",
    background: "#18221e",
    color: "#fff",
    borderRadius: "7px",
    padding: "10px 15px",
    cursor: "pointer",
    fontSize: "11px",
    fontWeight: 700,
  },

  brandBanner: {
    marginTop: "50px",
    padding: "35px",
    borderRadius: "16px",
    background:
      "linear-gradient(135deg, #18221e, #27372f)",
    color: "#fff",
    display: "grid",
    gridTemplateColumns:
      "1.4fr 1fr auto",
    alignItems: "center",
    gap: "30px",
  },

  bannerEyebrow: {
    margin: "0 0 8px",
    color: "#7ed6b0",
    fontSize: "9px",
    letterSpacing: "2px",
    fontWeight: 800,
  },

  bannerTitle: {
    margin: 0,
    fontSize: "30px",
    lineHeight: 1.1,
    letterSpacing: "-0.5px",
  },

  bannerText: {
    margin: 0,
    color: "#b9c5bf",
    fontSize: "13px",
    lineHeight: 1.7,
  },

  bannerButton: {
    border: "1px solid #668376",
    background: "transparent",
    color: "#fff",
    borderRadius: "7px",
    padding: "13px 18px",
    cursor: "pointer",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },

  emptyPage: {
    minHeight: "650px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "50px 20px",
  },

  emptyCircle: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    background: "#eef8f3",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "34px",
    marginBottom: "25px",
  },

  emptyTitle: {
    margin: "10px 0 15px",
    fontSize: "48px",
    lineHeight: 1.05,
    letterSpacing: "-2px",
  },

  emptyDescription: {
    maxWidth: "480px",
    color: "#7d8782",
    lineHeight: 1.7,
    marginBottom: "25px",
  },

  primaryButton: {
    border: "none",
    background: "#159765",
    color: "#fff",
    padding: "14px 24px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 800,
    fontSize: "13px",
  },

  noResults: {
    textAlign: "center",
    padding: "70px 20px",
    border: "1px solid #e8ecea",
    borderRadius: "14px",
  },

  noResultsIcon: {
    fontSize: "35px",
    color: "#159765",
  },

  loadingPage: {
    minHeight: "600px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    color: "#69736e",
  },

  loadingLogo: {
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    background: "#18221e",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: 800,
    marginBottom: "20px",
  },

  loadingLine: {
    width: "80px",
    height: "2px",
    background: "#159765",
    marginBottom: "20px",
  },

  errorPage: {
    minHeight: "600px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },

  errorIcon: {
    width: "55px",
    height: "55px",
    borderRadius: "50%",
    background: "#fff0f0",
    color: "#c53d3d",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: 800,
    marginBottom: "15px",
  },
};

export default Orders;