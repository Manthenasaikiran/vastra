import React, {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../api";

// =====================================================
// TYPES
// =====================================================

interface Product {
  id?: number;
  name?: string;
  brand?: string;
  imageUrl?: string;
  price?: number;
}

interface OrderItem {
  id?: number;
  productId?: number;
  quantity?: number;
  price?: number;
  product?: Product;
  name?: string;
  imageUrl?: string;
}

interface Order {
  id?: number;
  orderId?: string | number;
  orderNumber?: string;

  totalAmount?: number;
  total?: number;
  amount?: number;
  subtotal?: number;

  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;

  createdAt?: string;

  orderItems?: OrderItem[];
  items?: OrderItem[];

  user?: {
    name?: string;
    email?: string;
    phone?: string;
  };

  shippingAddress?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
}

// =====================================================
// PAYMENT COMPONENT
// =====================================================

const Payment: React.FC = () => {
  const navigate = useNavigate();

  // ===================================================
  // STATE
  // ===================================================

  const [order, setOrder] =
    useState<Order | null>(null);

  const [amount, setAmount] =
    useState<number>(0);

  const [pageLoading, setPageLoading] =
    useState(true);

  const [loading, setLoading] =
    useState(false);

  const [codLoading, setCodLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [paymentSuccess, setPaymentSuccess] =
    useState(false);

  // ===================================================
  // GET ORDER ID
  // ===================================================

  const getOrderId = (): number | null => {
    const storedOrderId =
      localStorage.getItem("orderId");

    const orderId =
      Number(storedOrderId);

    if (
      !storedOrderId ||
      !orderId ||
      Number.isNaN(orderId)
    ) {
      return null;
    }

    return orderId;
  };

  // ===================================================
  // GET ORDER TOTAL
  // ===================================================

  const getOrderTotal = (
    orderData: Order
  ): number => {
    return Number(
      orderData.totalAmount ??
        orderData.total ??
        orderData.amount ??
        orderData.subtotal ??
        0
    );
  };

  // ===================================================
  // GET ORDER ITEMS
  // ===================================================

  const getOrderItems = (
    orderData: Order
  ): OrderItem[] => {
    if (
      Array.isArray(
        orderData.orderItems
      )
    ) {
      return orderData.orderItems;
    }

    if (
      Array.isArray(
        orderData.items
      )
    ) {
      return orderData.items;
    }

    return [];
  };

  // ===================================================
  // LOAD ORDER
  // ===================================================

  const loadOrder = async () => {
    try {
      setPageLoading(true);
      setError("");

      const orderId =
        getOrderId();

      if (!orderId) {
        setError(
          "Order not found. Please place an order first."
        );

        return;
      }

      const response =
        await API.get(
          `/orders/${orderId}`
        );

      const orderData: Order =
        response.data?.order ||
        response.data?.data ||
        response.data;

      if (!orderData) {
        setError(
          "Unable to load your order."
        );

        return;
      }

      const total =
        getOrderTotal(
          orderData
        );

      if (
        !total ||
        total <= 0
      ) {
        setError(
          "Invalid order amount. Please return to your cart and try again."
        );

        return;
      }

      setOrder(orderData);
      setAmount(total);
    } catch (err: any) {

      setError(
        err?.response?.data?.message ||
          "Unable to load your order. Please try again."
      );
    } finally {
      setPageLoading(false);
    }
  };

  // ===================================================
  // INITIAL LOAD
  // ===================================================

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===================================================
  // ORDER ITEMS
  // ===================================================

  const orderItems = useMemo(() => {
    if (!order) {
      return [];
    }

    return getOrderItems(
      order
    );
  }, [order]);

  // ===================================================
  // TOTAL ITEMS
  // ===================================================

  const totalItems = useMemo(() => {
    return orderItems.reduce(
      (total, item) =>
        total +
        Number(
          item.quantity || 1
        ),
      0
    );
  }, [orderItems]);

  // ===================================================
  // FIRST PRODUCT IMAGE
  // ===================================================

  const firstImage = useMemo(() => {
    const item =
      orderItems[0];

    return (
      item?.product?.imageUrl ||
      item?.imageUrl ||
      ""
    );
  }, [orderItems]);

  // ===================================================
  // FIRST PRODUCT NAME
  // ===================================================

  const firstProductName =
    useMemo(() => {
      const item =
        orderItems[0];

      return (
        item?.product?.name ||
        item?.name ||
        "Vastra Fashion Collection"
      );
    }, [orderItems]);

  // ===================================================
  // FORMAT MONEY
  // ===================================================

  const formatMoney = (
    value: number
  ) => {
    return value.toLocaleString(
      "en-IN",
      {
        maximumFractionDigits: 0,
      }
    );
  };

  // ===================================================
  // RAZORPAY PAYMENT
  // ===================================================

  const createRazorpayOrder =
    async () => {
      if (
        !amount ||
        amount <= 0
      ) {
        setError(
          "Invalid order amount."
        );

        return;
      }

      const orderId =
        getOrderId();

      if (!orderId) {
        setError(
          "Order not found. Please place an order first."
        );

        return;
      }

      try {
        setLoading(true);
        setError("");

        const response =
          await API.post(
            "/payment/create-order",
            {
              amount,
              orderId,
            }
          );

        if (response.data?.alreadyPaid || response.data?.payment?.status === "SUCCESS") {
          const verifiedOrderResponse = await API.get(`/orders/${orderId}`);
          const verifiedOrder = verifiedOrderResponse.data?.order || verifiedOrderResponse.data?.data || verifiedOrderResponse.data;
          setPaymentSuccess(true);
          navigate(`/order-success?orderId=${encodeURIComponent(String(orderId))}&method=RAZORPAY`, { replace: true, state: { order: verifiedOrder } });
          return;
        }

        const razorpayOrder = response.data?.razorpayOrder;
        if (!razorpayOrder) {
          throw new Error("Unable to create Razorpay order. Please try again.");
        }

        // =================================================
        // RAZORPAY OPTIONS
        // =================================================

        const options = {
          key:
            process.env
              .REACT_APP_RAZORPAY_KEY_ID,

          amount:
            razorpayOrder.amount,

          currency: "INR",

          name: "Vastra",

          description:
            "Premium Fashion Purchase",

          order_id:
            razorpayOrder.id,

          image:
            "/logo192.png",

          prefill: {
            name:
              order?.user?.name ||
              order?.shippingAddress
                ?.name ||
              "",

            email:
              order?.user?.email ||
              "",

            contact:
              order?.user?.phone ||
              order?.shippingAddress
                ?.phone ||
              "",
          },

          notes: {
            orderId:
              String(orderId),

            brand: "Vastra",
          },

          theme: {
            color: "#159765",
          },

          modal: {
            escape: true,

            backdropclose: false,

            ondismiss: () => {

              setLoading(false);
            },
          },

          handler:
            async (
              paymentResponse: any
            ) => {
              try {

                setLoading(true);

                await API.post(
                  "/payment/verify",
                  paymentResponse
                );

                const verifiedOrderResponse = await API.get(`/orders/${orderId}`);
                const verifiedOrder =
                  verifiedOrderResponse.data?.order ||
                  verifiedOrderResponse.data?.data ||
                  verifiedOrderResponse.data;

                setPaymentSuccess(true);

                // The success page receives the exact order id and payment method.
                setTimeout(() => {
                  navigate(`/order-success?orderId=${encodeURIComponent(String(orderId))}&method=RAZORPAY`, {
                    replace: true,
                    state: { order: verifiedOrder },
                  });
                }, 700);
              } catch (
                verifyError: any
              ) {

                setError(
                  verifyError
                    ?.response
                    ?.data
                    ?.message ||
                    "Payment verification failed. Please contact Vastra support."
                );

                setLoading(
                  false
                );
              }
            },
        };

        const Razorpay =
          (
            window as any
          ).Razorpay;

        if (!Razorpay) {
          throw new Error(
            "Razorpay SDK not loaded. Please check index.html."
          );
        }

        const razorpay =
          new Razorpay(
            options
          );

        razorpay.open();
      } catch (err: any) {

        setError(
          err?.response?.data
            ?.message ||
            err?.message ||
            "Unable to create payment order."
        );
      } finally {
        setLoading(false);
      }
    };

  // ===================================================
  // CASH ON DELIVERY
  // ===================================================

  const createCODOrder =
    async () => {
      const orderId =
        getOrderId();

      if (!orderId) {
        setError(
          "Order not found. Please place an order first."
        );

        return;
      }

      try {
        setCodLoading(true);
        setError("");

        await API.post(
            "/payment/cod",
            {
              orderId,
            }
          );

        const confirmedOrderResponse = await API.get(`/orders/${orderId}`);
        const confirmedOrder =
          confirmedOrderResponse.data?.order ||
          confirmedOrderResponse.data?.data ||
          confirmedOrderResponse.data;

        setPaymentSuccess(true);

        setTimeout(() => {
          navigate(`/order-success?orderId=${encodeURIComponent(String(orderId))}&method=COD`, {
            replace: true,
            state: { order: confirmedOrder },
          });
        }, 700);
      } catch (err: any) {

        setError(
          err?.response?.data
            ?.message ||
            "Unable to place Cash on Delivery order."
        );
      } finally {
        setCodLoading(false);
      }
    };

  // ===================================================
  // LOADING SCREEN
  // ===================================================

  if (pageLoading) {
    return (
      <Layout>
        <div
          style={
            styles.loadingPage
          }
        >
          <div
            style={
              styles.loadingCircle
            }
          >
            V
          </div>

          <div
            style={
              styles.loadingLine
            }
          />

          <h2>
            Preparing your
            checkout
          </h2>

          <p>
            Creating a premium
            Vastra experience...
          </p>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // SUCCESS SCREEN
  // ===================================================

  if (paymentSuccess) {
    return (
      <Layout>
        <div
          style={
            styles.successPage
          }
        >
          <div
            style={
              styles.successCircle
            }
          >
            ✓
          </div>

          <p
            style={
              styles.successEyebrow
            }
          >
            VASTRA
          </p>

          <h1
            style={
              styles.successTitle
            }
          >
            Payment
            <br />
            Successful
          </h1>

          <p
            style={
              styles.successText
            }
          >
            Thank you for choosing
            Vastra. Your order is
            being prepared with
            care.
          </p>

          <div
            style={
              styles.successAmount
            }
          >
            ₹{formatMoney(amount)}
          </div>

          <p
            style={
              styles.redirectText
            }
          >
            Taking you to your
            orders...
          </p>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // ERROR + NO ORDER
  // ===================================================

  if (
    error &&
    !order
  ) {
    return (
      <Layout>
        <div
          style={
            styles.errorPage
          }
        >
          <div
            style={
              styles.errorCircle
            }
          >
            !
          </div>

          <p
            style={
              styles.successEyebrow
            }
          >
            VASTRA CHECKOUT
          </p>

          <h1
            style={
              styles.errorTitle
            }
          >
            We couldn't
            <br />
            load your order
          </h1>

          <p
            style={
              styles.errorText
            }
          >
            {error}
          </p>

          <button
            onClick={() =>
              navigate(
                "/cart"
              )
            }
            style={
              styles.primaryButton
            }
          >
            Return to Cart →
          </button>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // MAIN PAYMENT PAGE
  // ===================================================

  return (
    <Layout>
      <div
        style={
          styles.page
        }
      >
        {/* =================================================
            TOP BAR
        ================================================= */}

        <div
          style={
            styles.topBar
          }
        >
          <div>
            <div
              style={
                styles.brandLogo
              }
            >
              VASTRA
            </div>

            <div
              style={
                styles.brandSub
              }
            >
              ELEVATED EVERYDAY
            </div>
          </div>

          <div
            style={
              styles.secureTop
            }
          >
            <span
              style={
                styles.lockIcon
              }
            >
              🔒
            </span>

            <div>
              <strong>
                SECURE CHECKOUT
              </strong>

              <span>
                Your payment is
                protected
              </span>
            </div>
          </div>
        </div>

        {/* =================================================
            ERROR ALERT
        ================================================= */}

        {error && (
          <div
            style={
              styles.errorAlert
            }
          >
            <span>
              ⚠
            </span>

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

        {/* =================================================
            HEADING
        ================================================= */}

        <section
          style={
            styles.hero
          }
        >
          <div>
            <p
              style={
                styles.eyebrow
              }
            >
              VASTRA / CHECKOUT
            </p>

            <h1
              style={
                styles.heading
              }
            >
              Complete your
              <br />
              purchase.
            </h1>

            <p
              style={
                styles.heroText
              }
            >
              Your style deserves a
              beautiful finish.
            </p>
          </div>

          <div
            style={
              styles.stepIndicator
            }
          >
            <div
              style={
                styles.stepDone
              }
            >
              <span>
                ✓
              </span>
              <small>
                CART
              </small>
            </div>

            <div
              style={
                styles.stepLine
              }
            />

            <div
              style={
                styles.stepActive
              }
            >
              <span>
                2
              </span>
              <small>
                PAYMENT
              </small>
            </div>

            <div
              style={
                styles.stepLine
              }

            />

            <div
              style={
                styles.stepInactive
              }
            >
              <span>
                3
              </span>
              <small>
                COMPLETE
              </small>
            </div>
          </div>
        </section>

        {/* =================================================
            MAIN GRID
        ================================================= */}

        <div
          style={
            styles.checkoutGrid
          }
        >
          {/* =================================================
              ORDER SUMMARY
          ================================================= */}

          <section
            style={
              styles.summaryCard
            }
          >
            <div
              style={
                styles.cardHeader
              }
            >
              <div>
                <p
                  style={
                    styles.cardEyebrow
                  }
                >
                  YOUR VASTRA ORDER
                </p>

                <h2
                  style={
                    styles.cardTitle
                  }
                >
                  Order Summary
                </h2>
              </div>

              <div
                style={
                  styles.itemBadge
                }
              >
                {totalItems}{" "}
                {totalItems ===
                1
                  ? "ITEM"
                  : "ITEMS"}
              </div>
            </div>

            {/* PRODUCT */}
            <div
              style={
                styles.productRow
              }
            >
              <div
                style={
                  styles.productImageBox
                }
              >
                {firstImage ? (
                  <img
                    src={
                      firstImage
                    }
                    alt={
                      firstProductName
                    }
                    style={
                      styles.productImage
                    }
                  />
                ) : (
                  <div
                    style={
                      styles.imageFallback
                    }
                  >
                    V
                  </div>
                )}
              </div>

              <div
                style={
                  styles.productInfo
                }
              >
                <span
                  style={
                    styles.productLabel
                  }
                >
                  VASTRA COLLECTION
                </span>

                <h3
                  style={
                    styles.productName
                  }
                >
                  {firstProductName}
                </h3>

                <p
                  style={
                    styles.productQuantity
                  }
                >
                  {totalItems}{" "}
                  {totalItems ===
                  1
                    ? "item"
                    : "items"}{" "}
                  selected for you
                </p>
              </div>
            </div>

            {/* OTHER ITEMS */}
            {orderItems
              .slice(1, 4)
              .map(
                (
                  item,
                  index
                ) => (
                  <div
                    key={
                      item.id ||
                      item.productId ||
                      index
                    }
                    style={
                      styles.smallProductRow
                    }
                  >
                    <div
                      style={
                        styles.smallProductNumber
                      }
                    >
                      {index +
                        2}
                    </div>

                    <div>
                      <strong>
                        {item
                          ?.product
                          ?.name ||
                          item?.name ||
                          "Fashion Item"}
                      </strong>

                      <span>
                        Qty{" "}
                        {item.quantity ||
                          1}
                      </span>
                    </div>
                  </div>
                )
              )}

            {/* PRICE */}
            <div
              style={
                styles.priceBox
              }
            >
              <div
                style={
                  styles.priceRow
                }
              >
                <span>
                  Subtotal
                </span>

                <strong>
                  ₹
                  {formatMoney(
                    amount
                  )}
                </strong>
              </div>

              <div
                style={
                  styles.priceRow
                }
              >
                <span>
                  Delivery
                </span>

                <strong
                  style={
                    styles.freeText
                  }
                >
                  FREE
                </strong>
              </div>

              <div
                style={
                  styles.priceDivider
                }
              />

              <div
                style={
                  styles.totalRow
                }
              >
                <div>
                  <span>
                    TOTAL PAYABLE
                  </span>

                  <small>
                    Inclusive of applicable
                    charges
                  </small>
                </div>

                <strong>
                  ₹
                  {formatMoney(
                    amount
                  )}
                </strong>
              </div>
            </div>

            {/* BENEFITS */}
            <div
              style={
                styles.benefits
              }
            >
              <div
                style={
                  styles.benefit
                }
              >
                <span>
                  ✓
                </span>

                <div>
                  <strong>
                    Premium Quality
                  </strong>

                  <small>
                    Carefully selected
                    fashion
                  </small>
                </div>
              </div>

              <div
                style={
                  styles.benefit
                }
              >
                <span>
                  ✓
                </span>

                <div>
                  <strong>
                    Secure Delivery
                  </strong>

                  <small>
                    Delivered with care
                  </small>
                </div>
              </div>

              <div
                style={
                  styles.benefit
                }
              >
                <span>
                  ✓
                </span>

                <div>
                  <strong>
                    Easy Support
                  </strong>

                  <small>
                    We're here for you
                  </small>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================
              PAYMENT CARD
          ================================================= */}

          <section
            style={
              styles.paymentCard
            }
          >
            <div
              style={
                styles.paymentHeader
              }
            >
              <div>
                <p
                  style={
                    styles.cardEyebrow
                  }
                >
                  PAYMENT METHOD
                </p>

                <h2
                  style={
                    styles.cardTitle
                  }
                >
                  Choose how to pay
                </h2>
              </div>

              <div
                style={
                  styles.secureBadge
                }
              >
                🔒 SECURE
              </div>
            </div>

            {/* PAY ONLINE */}
            <button
              onClick={
                createRazorpayOrder
              }
              disabled={
                loading ||
                codLoading
              }
              style={{
                ...styles.onlineButton,

                opacity:
                  loading ||
                  codLoading
                    ? 0.7
                    : 1,

                cursor:
                  loading ||
                  codLoading
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              <div
                style={
                  styles.paymentButtonLeft
                }
              >
                <div
                  style={
                    styles.paymentIcon
                  }
                >
                  💳
                </div>

                <div>
                  <strong>
                    {loading
                      ? "Opening secure payment..."
                      : "Pay Online"}
                  </strong>

                  <span>
                    UPI • Cards • Net
                    Banking • Wallets
                  </span>
                </div>
              </div>

              <div
                style={
                  styles.paymentButtonAmount
                }
              >
                {loading
                  ? "..."
                  : `₹${formatMoney(
                      amount
                    )}`}
                <span>
                  →
                </span>
              </div>
            </button>

            {/* TRUSTED PAYMENT */}
            <div
              style={
                styles.paymentTrust
              }
            >
              <span>
                🔐
              </span>

              <div>
                <strong>
                  Protected by secure
                  payment technology
                </strong>

                <small>
                  Your card and payment
                  details are encrypted.
                </small>
              </div>
            </div>

            {/* DIVIDER */}
            <div
              style={
                styles.orDivider
              }
            >
              <span />
              <strong>
                OR
              </strong>
              <span />
            </div>

            {/* COD */}
            <button
              onClick={
                createCODOrder
              }
              disabled={
                loading ||
                codLoading
              }
              style={{
                ...styles.codButton,

                opacity:
                  loading ||
                  codLoading
                    ? 0.7
                    : 1,

                cursor:
                  loading ||
                  codLoading
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              <div
                style={
                  styles.paymentButtonLeft
                }
              >
                <div
                  style={
                    styles.codIcon
                  }
                >
                  ₹
                </div>

                <div>
                  <strong>
                    {codLoading
                      ? "Placing your order..."
                      : "Cash on Delivery"}
                  </strong>

                  <span>
                    Pay when your order
                    arrives
                  </span>
                </div>
              </div>

              <span
                style={
                  styles.arrowDark
                }
              >
                →
              </span>
            </button>

            {/* COD NOTE */}
            <div
              style={
                styles.codNote
              }
            >
              <span>
                ✓
              </span>

              <span>
                Available for eligible
                delivery locations
              </span>
            </div>

            {/* SECURITY FOOTER */}
            <div
              style={
                styles.securityFooter
              }
            >
              <div>
                <span>
                  🔒
                </span>

                <strong>
                  100% Secure
                </strong>
              </div>

              <div>
                <span>
                  ↩
                </span>

                <strong>
                  Easy Returns
                </strong>
              </div>

              <div>
                <span>
                  ♡
                </span>

                <strong>
                  Vastra Support
                </strong>
              </div>
            </div>
          </section>
        </div>

        {/* =================================================
            BRAND MESSAGE
        ================================================= */}

        <section
          style={
            styles.brandBanner
          }
        >
          <div
            style={
              styles.brandBannerLogo
            }
          >
            V
          </div>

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
              Wear confidence.
              <br />
              Live beautifully.
            </h2>
          </div>

          <p
            style={
              styles.bannerText
            }
          >
            Thoughtfully selected
            fashion, premium quality
            and an experience designed
            around you.
          </p>
        </section>

        {/* =================================================
            FOOTER TRUST
        ================================================= */}

        <div
          style={
            styles.bottomTrust
          }
        >
          <span>
            🔒 SECURE CHECKOUT
          </span>

          <span>
            •
          </span>

          <span>
            PREMIUM VASTRA EXPERIENCE
          </span>

          <span>
            •
          </span>

          <span>
            MADE FOR YOUR STYLE
          </span>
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
  // ===================================================
  // PAGE
  // ===================================================

  page: {
    maxWidth: "1180px",
    margin: "0 auto",
    padding: "30px 22px 70px",
    color: "#18221e",
  },

  // ===================================================
  // TOP BAR
  // ===================================================

  topBar: {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "center",
    padding:
      "10px 0 25px",
    borderBottom:
      "1px solid #e8ece9",
    gap: "20px",
  },

  brandLogo: {
    fontSize: "25px",
    fontWeight: 900,
    letterSpacing: "4px",
    color: "#18221e",
  },

  brandSub: {
    marginTop: "3px",
    fontSize: "8px",
    letterSpacing: "2.5px",
    color: "#159765",
    fontWeight: 800,
  },

  secureTop: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    color: "#64706a",
  },

  lockIcon: {
    fontSize: "18px",
  },

  secureTopStrong: {
    fontSize: "10px",
  },

  secureTopSpan: {
    fontSize: "9px",
  },

  // ===================================================
  // ERROR
  // ===================================================

  errorAlert: {
    marginTop: "20px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "13px 16px",
    border:
      "1px solid #f1caca",
    background: "#fff7f7",
    color: "#b33b3b",
    borderRadius: "9px",
    fontSize: "12px",
  },

  closeError: {
    marginLeft: "auto",
    border: "none",
    background: "transparent",
    color: "#b33b3b",
    fontSize: "18px",
    cursor: "pointer",
  },

  // ===================================================
  // HERO
  // ===================================================

  hero: {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "flex-end",
    gap: "35px",
    padding:
      "45px 0 35px",
    flexWrap: "wrap",
  },

  eyebrow: {
    margin: 0,
    color: "#159765",
    fontSize: "9px",
    letterSpacing: "2.5px",
    fontWeight: 900,
  },

  heading: {
    margin:
      "12px 0 10px",
    fontSize: "48px",
    lineHeight: 1.02,
    letterSpacing: "-2px",
    fontWeight: 850,
  },

  heroText: {
    margin: 0,
    color: "#7a8580",
    fontSize: "14px",
  },

  // ===================================================
  // STEPS
  // ===================================================

  stepIndicator: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "5px",
  },

  stepDone: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    color: "#159765",
  },

  stepActive: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    color: "#18221e",
  },

  stepInactive: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    color: "#a8afac",
  },

  stepLine: {
    width: "35px",
    height: "1px",
    background: "#dce3df",
    marginBottom: "17px",
  },

  // ===================================================
  // CHECKOUT GRID
  // ===================================================

  checkoutGrid: {
    display: "grid",
    gridTemplateColumns:
      "1fr 1fr",
    gap: "22px",
    alignItems: "start",
  },

  // ===================================================
  // CARDS
  // ===================================================

  summaryCard: {
    background: "#fff",
    border:
      "1px solid #e3e9e5",
    borderRadius: "16px",
    padding: "27px",
    boxShadow:
      "0 12px 45px rgba(24,34,30,0.055)",
  },

  paymentCard: {
    background: "#fff",
    border:
      "1px solid #e3e9e5",
    borderRadius: "16px",
    padding: "27px",
    boxShadow:
      "0 12px 45px rgba(24,34,30,0.055)",
  },

  cardHeader: {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "flex-start",
    gap: "15px",
    marginBottom: "24px",
  },

  paymentHeader: {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "flex-start",
    gap: "15px",
    marginBottom: "25px",
  },

  cardEyebrow: {
    margin:
      "0 0 6px",
    color: "#159765",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: 900,
  },

  cardTitle: {
    margin: 0,
    fontSize: "24px",
    letterSpacing: "-0.7px",
  },

  itemBadge: {
    background: "#f0f7f3",
    color: "#159765",
    padding:
      "7px 10px",
    borderRadius: "20px",
    fontSize: "8px",
    fontWeight: 900,
    letterSpacing: "1px",
  },

  secureBadge: {
    background: "#f0f7f3",
    color: "#159765",
    padding:
      "7px 10px",
    borderRadius: "20px",
    fontSize: "8px",
    fontWeight: 900,
    letterSpacing: "0.8px",
  },

  // ===================================================
  // PRODUCT
  // ===================================================

  productRow: {
    display: "flex",
    gap: "17px",
    paddingBottom: "23px",
    borderBottom:
      "1px solid #edf0ee",
  },

  productImageBox: {
    width: "115px",
    height: "135px",
    minWidth: "115px",
    overflow: "hidden",
    borderRadius: "10px",
    background: "#f3f5f4",
  },

  productImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },

  imageFallback: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(135deg,#18221e,#2d4439)",
    color: "#fff",
    fontSize: "38px",
    fontWeight: 900,
  },

  productInfo: {
    paddingTop: "6px",
    minWidth: 0,
  },

  productLabel: {
    color: "#159765",
    fontSize: "8px",
    fontWeight: 900,
    letterSpacing: "1.8px",
  },

  productName: {
    margin:
      "9px 0 8px",
    fontSize: "20px",
    lineHeight: 1.15,
  },

  productQuantity: {
    margin: 0,
    color: "#808a85",
    fontSize: "12px",
    lineHeight: 1.5,
  },

  smallProductRow: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding:
      "13px 0",
    borderBottom:
      "1px solid #f0f2f1",
  },

  smallProductNumber: {
    width: "27px",
    height: "27px",
    borderRadius: "50%",
    background: "#f2f6f4",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "10px",
    fontWeight: 800,
  },

  // ===================================================
  // PRICE
  // ===================================================

  priceBox: {
    padding:
      "22px 0 5px",
  },

  priceRow: {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "center",
    padding:
      "7px 0",
    color: "#727c77",
    fontSize: "12px",
  },

  freeText: {
    color: "#159765",
    fontSize: "10px",
    letterSpacing: "1px",
  },

  priceDivider: {
    height: "1px",
    background: "#e5eae7",
    margin:
      "14px 0",
  },

  totalRow: {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "center",
    gap: "20px",
  },

  totalRowSpan: {
    display: "block",
    fontSize: "8px",
    letterSpacing: "1.5px",
    fontWeight: 900,
    color: "#69736e",
  },

  totalRowSmall: {
    display: "block",
    marginTop: "4px",
    fontSize: "9px",
    color: "#9aa19e",
  },

  totalRowStrong: {
    fontSize: "26px",
    color: "#18221e",
  },

  // ===================================================
  // BENEFITS
  // ===================================================

  benefits: {
    marginTop: "20px",
    paddingTop: "20px",
    borderTop:
      "1px solid #edf0ee",
    display: "grid",
    gridTemplateColumns:
      "repeat(3,1fr)",
    gap: "10px",
  },

  benefit: {
    display: "flex",
    gap: "7px",
    alignItems: "flex-start",
  },

  benefitSpan: {
    color: "#159765",
    fontWeight: 900,
  },

  benefitStrong: {
    display: "block",
    fontSize: "9px",
  },

  benefitSmall: {
    display: "block",
    marginTop: "3px",
    color: "#919995",
    fontSize: "8px",
    lineHeight: 1.3,
  },

  // ===================================================
  // ONLINE BUTTON
  // ===================================================

  onlineButton: {
    width: "100%",
    border: "none",
    background:
      "linear-gradient(135deg,#159765,#08784d)",
    color: "#fff",
    padding:
      "16px 17px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent:
      "space-between",
    gap: "15px",
    boxShadow:
      "0 8px 22px rgba(21,151,101,0.18)",
  },

  paymentButtonLeft: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    textAlign: "left",
  },

  paymentIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "9px",
    background:
      "rgba(255,255,255,0.16)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "19px",
  },

  paymentButtonAmount: {
    fontSize: "14px",
    fontWeight: 900,
    whiteSpace: "nowrap",
  },

  onlineButtonStrong: {
    display: "block",
    fontSize: "14px",
  },

  onlineButtonSpan: {
    display: "block",
    marginTop: "4px",
    fontSize: "9px",
    opacity: 0.78,
  },

  paymentTrust: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    marginTop: "14px",
    padding: "11px",
    background: "#f7faf8",
    borderRadius: "8px",
    color: "#65716b",
  },

  paymentTrustStrong: {
    display: "block",
    fontSize: "9px",
  },

  paymentTrustSmall: {
    display: "block",
    marginTop: "3px",
    fontSize: "8px",
    color: "#929b96",
  },

  // ===================================================
  // DIVIDER
  // ===================================================

  orDivider: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    margin:
      "24px 0",
    color: "#9ca39f",
    fontSize: "9px",
  },

  orDividerSpan: {
    flex: 1,
    height: "1px",
    background: "#e7ebe9",
  },

  // ===================================================
  // COD
  // ===================================================

  codButton: {
    width: "100%",
    border:
      "1px solid #dce3df",
    background: "#fff",
    color: "#18221e",
    padding:
      "15px 17px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent:
      "space-between",
    gap: "15px",
  },

  codIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "9px",
    background: "#f7f0df",
    color: "#a96d12",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
    fontWeight: 900,
  },

  codButtonStrong: {
    display: "block",
    fontSize: "13px",
  },

  codButtonSpan: {
    display: "block",
    marginTop: "4px",
    fontSize: "9px",
    color: "#89928d",
  },

  arrowDark: {
    fontSize: "20px",
    color: "#18221e",
  },

  codNote: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    marginTop: "10px",
    color: "#7d8782",
    fontSize: "9px",
  },

  // ===================================================
  // SECURITY FOOTER
  // ===================================================

  securityFooter: {
    marginTop: "27px",
    paddingTop: "20px",
    borderTop:
      "1px solid #edf0ee",
    display: "flex",
    justifyContent:
      "space-between",
    gap: "8px",
  },

  securityFooterDiv: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    color: "#69746e",
    fontSize: "8px",
  },

  // ===================================================
  // BRAND BANNER
  // ===================================================

  brandBanner: {
    marginTop: "24px",
    padding:
      "28px 30px",
    borderRadius: "14px",
    background:
      "linear-gradient(135deg,#17241f,#293a32)",
    color: "#fff",
    display: "grid",
    gridTemplateColumns:
      "55px 1fr 1fr",
    alignItems: "center",
    gap: "20px",
  },

  brandBannerLogo: {
    width: "48px",
    height: "48px",
    borderRadius: "50%",
    border:
      "1px solid #6b887b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "21px",
    fontWeight: 900,
  },

  bannerEyebrow: {
    margin:
      "0 0 6px",
    color: "#7ed6b0",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: 900,
  },

  bannerTitle: {
    margin: 0,
    fontSize: "22px",
    lineHeight: 1.15,
  },

  bannerText: {
    margin: 0,
    color: "#b7c4bd",
    fontSize: "11px",
    lineHeight: 1.7,
  },

  // ===================================================
  // BOTTOM TRUST
  // ===================================================

  bottomTrust: {
    display: "flex",
    justifyContent:
      "center",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginTop: "24px",
    color: "#9aa39e",
    fontSize: "8px",
    letterSpacing: "1.2px",
    fontWeight: 800,
  },

  // ===================================================
  // LOADING
  // ===================================================

  loadingPage: {
    minHeight: "650px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent:
      "center",
    textAlign: "center",
    color: "#69736e",
  },

  loadingCircle: {
    width: "65px",
    height: "65px",
    borderRadius: "50%",
    background: "#18221e",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: 900,
    marginBottom: "20px",
  },

  loadingLine: {
    width: "70px",
    height: "2px",
    background: "#159765",
    marginBottom: "20px",
  },

  // ===================================================
  // SUCCESS
  // ===================================================

  successPage: {
    minHeight: "700px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent:
      "center",
    textAlign: "center",
    padding: "30px",
  },

  successCircle: {
    width: "82px",
    height: "82px",
    borderRadius: "50%",
    background: "#eaf8f1",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "38px",
    fontWeight: 900,
    marginBottom: "25px",
  },

  successEyebrow: {
    margin: 0,
    color: "#159765",
    fontSize: "9px",
    letterSpacing: "2.5px",
    fontWeight: 900,
  },

  successTitle: {
    margin:
      "12px 0 15px",
    fontSize: "48px",
    lineHeight: 1,
    letterSpacing: "-2px",
  },

  successText: {
    maxWidth: "450px",
    color: "#7c8681",
    lineHeight: 1.7,
    fontSize: "14px",
  },

  successAmount: {
    marginTop: "15px",
    fontSize: "28px",
    fontWeight: 900,
    color: "#18221e",
  },

  redirectText: {
    marginTop: "12px",
    color: "#929b96",
    fontSize: "10px",
  },

  // ===================================================
  // ERROR PAGE
  // ===================================================

  errorPage: {
    minHeight: "650px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent:
      "center",
    textAlign: "center",
    padding: "30px",
  },

  errorCircle: {
    width: "65px",
    height: "65px",
    borderRadius: "50%",
    background: "#fff0f0",
    color: "#c53d3d",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: 900,
    marginBottom: "20px",
  },

  errorTitle: {
    margin:
      "12px 0 15px",
    fontSize: "42px",
    lineHeight: 1.05,
    letterSpacing: "-1.5px",
  },

  errorText: {
    maxWidth: "500px",
    color: "#7d8782",
    lineHeight: 1.7,
    fontSize: "13px",
    marginBottom: "20px",
  },

  primaryButton: {
    border: "none",
    background: "#159765",
    color: "#fff",
    padding:
      "13px 22px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: 800,
    fontSize: "12px",
  },
};

// =====================================================
// RESPONSIVE CSS
// =====================================================

if (
  typeof document !==
    "undefined" &&
  !document.getElementById(
    "vastra-premium-payment"
  )
) {
  const style =
    document.createElement(
      "style"
    );

  style.id =
    "vastra-premium-payment";

  style.innerHTML = `
    @media (max-width: 850px) {
      .vastra-payment-grid {
        grid-template-columns: 1fr !important;
      }
    }

    @media (max-width: 600px) {
      .vastra-payment-page {
        padding: 20px 14px 50px !important;
      }

      .vastra-payment-hero {
        padding: 30px 0 25px !important;
      }

      .vastra-payment-heading {
        font-size: 38px !important;
      }

      .vastra-payment-benefits {
        grid-template-columns: 1fr !important;
      }

      .vastra-payment-banner {
        grid-template-columns: 1fr !important;
      }

      .vastra-payment-security {
        flex-direction: column !important;
        align-items: flex-start !important;
      }
    }

    button {
      transition:
        transform 0.2s ease,
        box-shadow 0.2s ease,
        opacity 0.2s ease;
    }

    button:not(:disabled):hover {
      transform: translateY(-1px);
    }
  `;

  document.head.appendChild(
    style
  );
}

export default Payment;