import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../api";

interface CartItem {
  id: number;
  quantity: number;
  product: {
    id: number;
    name: string;
    price: number;
  };
  variant?: {
    id: number;
    size?: string | null;
    color?: string | null;
    pricePaise: number;
  } | null;
}

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
}

const Checkout: React.FC = () => {
  const navigate = useNavigate();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [address, setAddress] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [district, setDistrict] = useState("");
  const [postOffices, setPostOffices] = useState<Array<{name: string; pincode: string}>>([]);
  const [selectedPostOffice, setSelectedPostOffice] = useState("");
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeMessage, setPincodeMessage] = useState("");

  const [location, setLocation] =
    useState<LocationData | null>(null);

  const [locationLoading, setLocationLoading] =
    useState(false);

  const [locationError, setLocationError] =
    useState("");

  const [placingOrder, setPlacingOrder] =
    useState(false);

  // =====================================================
  // LOAD CART
  // =====================================================

  useEffect(() => {
    loadCart();
  }, []);

  useEffect(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("user") || "{}");
      setFullName(savedUser?.name || "");
      setPhone(savedUser?.mobile || "");
    } catch {
      // Invalid local user data will be handled by the login check at checkout.
    }
  }, []);

  const loadCart = async () => {
    try {
      const res = await API.get("/cart");

      console.log("CART RESPONSE:", res.data);

      const cartData =
        res.data?.cart ||
        res.data?.items ||
        res.data;

      if (Array.isArray(cartData)) {
        setCart(cartData);
      } else {
        setCart([]);
      }
    } catch (err) {
      console.error("LOAD CART ERROR:", err);
      setCart([]);
    }
  };

  // =====================================================
  // TOTAL
  // =====================================================

  const total = cart.reduce(
    (sum, item) => {
      const unitPrice = item.variant
        ? Number(item.variant.pricePaise || 0) / 100
        : Number(item.product?.price || 0);
      return sum + unitPrice * Number(item.quantity || 0);
    },
    0
  );

  // =====================================================
  // FAST PIN CODE LOOKUP
  // =====================================================

  useEffect(() => {
    const pin = postalCode.replace(/\D/g, "").slice(0, 6);
    if (pin.length !== 6) {
      setPostOffices([]);
      setDistrict("");
      setPincodeMessage("");
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setPincodeLoading(true);
        const response = await API.get(`/locations/pincode/${pin}`);
        if (!active) return;
        const data = response.data;
        setState(data?.state || "");
        setDistrict(data?.district || "");
        const offices = Array.isArray(data?.postOffices) ? data.postOffices : [];
        setPostOffices(offices.map((office: any) => ({ name: office.name, pincode: office.pincode || pin })));
        if (offices.length === 1) {
          setSelectedPostOffice(offices[0].name);
          setCity(offices[0].name);
        }
        setPincodeMessage(`${offices.length} delivery area${offices.length === 1 ? "" : "s"} found`);
      } catch (error: any) {
        if (!active) return;
        setPostOffices([]);
        setPincodeMessage(error?.response?.data?.message || "We could not find this PIN. You can still enter the address manually.");
      } finally {
        if (active) setPincodeLoading(false);
      }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [postalCode]);

  // =====================================================
  // CURRENT LOCATION
  // =====================================================

  const getCurrentLocation = () => {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError(
        "Your browser does not support location services."
      );
      return;
    }

    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        console.log(
          "CURRENT LOCATION:",
          locationData
        );

        setLocation(locationData);

        // Save temporarily
        localStorage.setItem(
          "checkoutLocation",
          JSON.stringify(locationData)
        );

        setLocationLoading(false);
      },

      (error) => {
        console.error(
          "LOCATION ERROR:",
          error
        );

        setLocationLoading(false);

        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError(
              "Location permission was denied. Please allow location access in your browser."
            );
            break;

          case error.POSITION_UNAVAILABLE:
            setLocationError(
              "Your current location is unavailable."
            );
            break;

          case error.TIMEOUT:
            setLocationError(
              "Location request timed out. Please try again."
            );
            break;

          default:
            setLocationError(
              "Unable to get your current location."
            );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // =====================================================
  // LOAD PREVIOUS LOCATION
  // =====================================================

  useEffect(() => {
    const savedLocation =
      localStorage.getItem(
        "checkoutLocation"
      );

    if (savedLocation) {
      try {
        setLocation(
          JSON.parse(savedLocation)
        );
      } catch {
        localStorage.removeItem(
          "checkoutLocation"
        );
      }
    }
  }, []);

  // =====================================================
  // PLACE ORDER
  // =====================================================

  const placeOrder = async () => {
    try {
      const user = JSON.parse(
        localStorage.getItem("user") || "{}"
      );

      if (!user.id) {
        alert("Please login first.");
        navigate("/login");
        return;
      }

      if (cart.length === 0) {
        alert(
          "Your cart is empty. Please add products first."
        );
        navigate("/cart");
        return;
      }

      if (!fullName.trim() || !phone.trim() || !address.trim() || !city.trim() || !state.trim() || !postalCode.trim()) {
        alert("Please complete your full delivery address before continuing.");
        return;
      }

      if (!location) {
        const confirmWithoutLocation =
          window.confirm(
            "You haven't selected your current location. Continue without GPS location?"
          );

        if (!confirmWithoutLocation) {
          return;
        }
      }

      setPlacingOrder(true);

      // -------------------------------------------------
      // PRODUCTION CHECKOUT
      // -------------------------------------------------
      // The backend reads product/variant prices and stock from the database.
      // The browser does not send prices or userId as trusted values.

      const res = await API.post("/orders/checkout", {
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          addressLine1: address.trim(),
          addressLine2: district.trim() ? `District: ${district.trim()}` : undefined,
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: "India",
        },
        cartItemIds: cart.map((item) => Number(item.id)),
      });

      console.log(
        "ORDER RESPONSE:",
        res.data
      );

      // =================================================
      // GET CREATED ORDER ID
      // =================================================

      const createdOrder =
        res.data?.order ||
        res.data;

      const orderId =
        createdOrder?.id ||
        createdOrder?.orderId;

      if (!orderId) {
        console.error(
          "ORDER ID NOT FOUND:",
          res.data
        );

        alert(
          "Order was created but order ID was not returned."
        );

        return;
      }

      // -------------------------------------------------
      // SAVE ORDER INFORMATION
      // -------------------------------------------------

      localStorage.setItem(
        "orderId",
        String(orderId)
      );

      localStorage.setItem(
        "amount",
        String(total)
      );

      // Location is already stored in checkoutLocation
      // until the order is successfully created.

      alert(
        "Your Vastra order has been created successfully."
      );

      navigate("/payment");
    } catch (err: any) {
      console.error(
        "PLACE ORDER ERROR:",
        err?.response?.data || err
      );

      alert(
        err?.response?.data?.message ||
          "Unable to place order. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  // =====================================================
  // FORMAT LOCATION
  // =====================================================

  const latitudeText =
    location?.latitude.toFixed(6) || "";

  const longitudeText =
    location?.longitude.toFixed(6) || "";

  const accuracyText =
    location?.accuracy
      ? `${Math.round(
          location.accuracy
        )} meters`
      : "";

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <Layout>
      <div style={styles.page}>

        {/* ===============================================
            TOP
        =============================================== */}

        <div style={styles.topSection}>
          <div>
            <p style={styles.eyebrow}>
              VASTRA / CHECKOUT
            </p>

            <h1 style={styles.title}>
              Complete your
              <br />
              <span>Vastra order.</span>
            </h1>

            <p style={styles.subtitle}>
              A beautiful shopping experience,
              right to your doorstep.
            </p>
          </div>

          <div style={styles.secureBadge}>
            <span>✓</span>
            Secure Checkout
          </div>
        </div>

        {/* ===============================================
            MAIN GRID
        =============================================== */}

        <div style={styles.grid}>

          {/* =============================================
              LEFT
          ============================================= */}

          <div>

            {/* -------------------------------------------
                DELIVERY ADDRESS
            ------------------------------------------- */}

            <section style={styles.card}>

              <div style={styles.cardHeader}>
                <div style={styles.number}>
                  01
                </div>

                <div>
                  <p style={styles.cardEyebrow}>
                    DELIVERY
                  </p>

                  <h2 style={styles.cardTitle}>
                    Where should we deliver?
                  </h2>
                </div>
              </div>

              <label style={styles.label}>
                SHIPPING ADDRESS
              </label>

              <div style={styles.formGrid}>
                <div>
                  <label style={styles.label}>FULL NAME</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name"
                    style={styles.input}
                  />
                </div>
                <div>
                  <label style={styles.label}>PHONE</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    inputMode="tel"
                    style={styles.input}
                  />
                </div>
              </div>

              <label style={styles.label}>ADDRESS</label>

              <textarea
                rows={5}
                value={address}
                onChange={(e) =>
                  setAddress(
                    e.target.value
                  )
                }
                placeholder="House / Flat number, street, landmark, area..."
                style={styles.textarea}
              />

              <div style={styles.formGrid}>
                <div>
                  <label style={styles.label}>CITY / TOWN</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City / Town" style={styles.input} />
                </div>
                <div>
                  <label style={styles.label}>STATE</label>
                  <input value={state} onChange={(e) => setState(e.target.value)} placeholder="State" style={styles.input} />
                </div>
                <div>
                  <label style={styles.label}>PIN CODE</label>
                  <input value={postalCode} onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit PIN" inputMode="numeric" style={styles.input} />
                </div>
              </div>

              {pincodeLoading && <p style={{ margin: "8px 0 0", color: "#527568", fontSize: 13 }}>Finding your delivery area…</p>}
              {pincodeMessage && <p style={{ margin: "6px 0 0", color: "#66746e", fontSize: 13 }}>{pincodeMessage}</p>}

              <div style={styles.formGrid}>
                <div>
                  <label style={styles.label}>DISTRICT</label>
                  <input value={district} readOnly placeholder="Auto-filled from PIN" style={{ ...styles.input, background: "#f4f6f3" }} />
                </div>
                <div>
                  <label style={styles.label}>VILLAGE / LOCALITY / POST OFFICE</label>
                  <select value={selectedPostOffice} onChange={(e) => { setSelectedPostOffice(e.target.value); setCity(e.target.value); }} style={styles.input}>
                    <option value="">{postOffices.length ? "Select delivery area" : "Enter PIN to load areas"}</option>
                    {postOffices.map((office) => <option key={`${office.name}-${office.pincode}`} value={office.name}>{office.name}</option>)}
                  </select>
                </div>
              </div>

              <div style={styles.locationBox}>

                <div style={styles.locationIcon}>
                  📍
                </div>

                <div style={styles.locationContent}>

                  <strong>
                    Delivery Location
                  </strong>

                  {location ? (
                    <>
                      <p style={styles.locationSuccess}>
                        ✓ Current location captured
                      </p>

                      <p style={styles.coordinates}>
                        {latitudeText},{" "}
                        {longitudeText}
                      </p>

                      <span style={styles.accuracy}>
                        GPS accuracy:{" "}
                        {accuracyText}
                      </span>
                    </>
                  ) : (
                    <p style={styles.locationHint}>
                      Use your current location
                      for more accurate delivery.
                    </p>
                  )}

                </div>

                <button
                  type="button"
                  onClick={
                    getCurrentLocation
                  }
                  disabled={
                    locationLoading
                  }
                  style={
                    styles.locationButton
                  }
                >
                  {locationLoading
                    ? "Locating..."
                    : location
                    ? "Update Location"
                    : "Use My Location"}
                </button>

              </div>

              {locationError && (
                <div style={styles.errorBox}>
                  ⚠ {locationError}
                </div>
              )}

              <p style={styles.privacyText}>
                🔒 Your location is used only
                to help with order delivery.
              </p>

            </section>

            {/* -------------------------------------------
                ORDER ITEMS
            ------------------------------------------- */}

            <section style={styles.card}>

              <div style={styles.cardHeader}>
                <div style={styles.number}>
                  02
                </div>

                <div>
                  <p style={styles.cardEyebrow}>
                    YOUR SELECTION
                  </p>

                  <h2 style={styles.cardTitle}>
                    Your Vastra collection
                  </h2>
                </div>
              </div>

              {cart.length === 0 ? (
                <div style={styles.emptyCart}>
                  <span>🛍️</span>
                  <p>
                    Your cart is empty.
                  </p>

                  <button
                    onClick={() =>
                      navigate(
                        "/products"
                      )
                    }
                    style={
                      styles.secondaryButton
                    }
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                <div>
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      style={
                        styles.cartItem
                      }
                    >
                      <div
                        style={
                          styles.productPlaceholder
                        }
                      >
                        V
                      </div>

                      <div
                        style={
                          styles.productInfo
                        }
                      >
                        <strong>
                          {item.product.name}
                        </strong>

                        <span>
                          Quantity:{" "}
                          {item.quantity}
                        </span>
                      </div>

                      <strong
                        style={
                          styles.itemPrice
                        }
                      >
                        ₹
                        {(
                          (item.variant?.pricePaise !== undefined
                            ? Number(item.variant.pricePaise) / 100
                            : Number(item.product.price || 0)) *
                          Number(item.quantity)
                        ).toLocaleString(
                          "en-IN"
                        )}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

            </section>

          </div>

          {/* =============================================
              RIGHT SUMMARY
          ============================================= */}

          <aside style={styles.summary}>

            <div style={styles.summaryTop}>
              <p style={styles.cardEyebrow}>
                ORDER SUMMARY
              </p>

              <h2 style={styles.summaryTitle}>
                Almost yours.
              </h2>

              <p style={styles.summaryText}>
                Review your order before
                continuing to secure payment.
              </p>
            </div>

            <div style={styles.summaryDivider} />

            <div style={styles.summaryRow}>
              <span>
                Items
              </span>

              <strong>
                {cart.reduce(
                  (sum, item) =>
                    sum +
                    Number(
                      item.quantity
                    ),
                  0
                )}
              </strong>
            </div>

            <div style={styles.summaryRow}>
              <span>
                Subtotal
              </span>

              <strong>
                ₹
                {total.toLocaleString(
                  "en-IN"
                )}
              </strong>
            </div>

            <div style={styles.summaryRow}>
              <span>
                Delivery
              </span>

              <strong style={styles.free}>
                FREE
              </strong>
            </div>

            <div style={styles.summaryDivider} />

            <div style={styles.totalRow}>
              <div>
                <span>
                  TOTAL
                </span>

                <small>
                  Inclusive of delivery
                </small>
              </div>

              <strong>
                ₹
                {total.toLocaleString(
                  "en-IN"
                )}
              </strong>
            </div>

            {/* LOCATION STATUS */}

            <div
              style={{
                ...styles.locationStatus,
                ...(location
                  ? styles.locationReady
                  : styles.locationNotReady),
              }}
            >
              <span>
                {location ? "✓" : "○"}
              </span>

              <div>
                <strong>
                  {location
                    ? "Delivery location ready"
                    : "Delivery location not selected"}
                </strong>

                <small>
                  {location
                    ? "GPS coordinates will be attached to your order."
                    : "You can continue, but GPS improves delivery accuracy."}
                </small>
              </div>
            </div>

            <button
              onClick={placeOrder}
              disabled={
                placingOrder ||
                cart.length === 0
              }
              style={{
                ...styles.checkoutButton,
                opacity:
                  placingOrder ||
                  cart.length === 0
                    ? 0.6
                    : 1,
              }}
            >
              {placingOrder ? (
                <>
                  <span
                    style={
                      styles.spinner
                    }
                  />
                  Creating Order...
                </>
              ) : (
                <>
                  Continue to Payment
                  <span>→</span>
                </>
              )}
            </button>

            <div style={styles.trust}>
              <span>🔒</span>
              <span>
                Secure Vastra checkout
              </span>
            </div>

            <div style={styles.paymentLogos}>
              <span>UPI</span>
              <span>VISA</span>
              <span>MASTER</span>
              <span>COD</span>
            </div>

          </aside>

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
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "45px 22px 90px",
    color: "#18221e",
  },

  topSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "30px",
    paddingBottom: "42px",
    borderBottom:
      "1px solid #e5ebe7",
    flexWrap: "wrap",
  },

  eyebrow: {
    margin: 0,
    color: "#159765",
    fontSize: "10px",
    fontWeight: 900,
    letterSpacing: "2.5px",
  },

  title: {
    margin: "12px 0 10px",
    fontSize: "50px",
    lineHeight: 1,
    letterSpacing: "-2.5px",
    fontWeight: 850,
  },

  titleSpan: {
    color: "#159765",
  },

  subtitle: {
    margin: 0,
    color: "#7b8580",
    fontSize: "15px",
    lineHeight: 1.6,
  },

  secureBadge: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "11px 15px",
    borderRadius: "30px",
    background: "#eef8f3",
    color: "#16805a",
    fontSize: "12px",
    fontWeight: 800,
  },

  grid: {
    display: "grid",
    gridTemplateColumns:
      "minmax(0, 1.6fr) minmax(320px, 0.8fr)",
    gap: "25px",
    marginTop: "30px",
    alignItems: "start",
  },

  card: {
    background: "#fff",
    border: "1px solid #e4eae6",
    borderRadius: "16px",
    padding: "28px",
    marginBottom: "20px",
    boxShadow:
      "0 12px 40px rgba(24,34,30,0.045)",
  },

  cardHeader: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    marginBottom: "25px",
  },

  number: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    background: "#18221e",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "11px",
    fontWeight: 800,
  },

  cardEyebrow: {
    margin: "0 0 5px",
    color: "#159765",
    fontSize: "9px",
    letterSpacing: "2px",
    fontWeight: 900,
  },

  cardTitle: {
    margin: 0,
    fontSize: "22px",
    letterSpacing: "-0.5px",
  },

  label: {
    display: "block",
    marginBottom: "8px",
    color: "#78827d",
    fontSize: "9px",
    letterSpacing: "1.5px",
    fontWeight: 900,
  },

  textarea: {
    width: "100%",
    boxSizing: "border-box",
    resize: "vertical",
    padding: "15px",
    borderRadius: "10px",
    border: "1px solid #dce3df",
    outline: "none",
    fontSize: "14px",
    lineHeight: 1.6,
    color: "#18221e",
    background: "#fbfcfb",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "14px",
    marginBottom: "18px",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #dfe7e2",
    borderRadius: "14px",
    padding: "14px 15px",
    fontSize: "14px",
    outline: "none",
    background: "#fff",
  },

  locationBox: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginTop: "15px",
    padding: "16px",
    borderRadius: "12px",
    background:
      "linear-gradient(135deg,#f5faf7,#eef8f3)",
    border: "1px solid #dcece4",
  },

  locationIcon: {
    width: "42px",
    height: "42px",
    minWidth: "42px",
    borderRadius: "50%",
    background: "#159765",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "19px",
  },

  locationContent: {
    flex: 1,
    minWidth: 0,
  },

  locationSuccess: {
    margin: "4px 0 0",
    color: "#16805a",
    fontSize: "12px",
    fontWeight: 700,
  },

  coordinates: {
    margin: "4px 0",
    color: "#39463f",
    fontSize: "11px",
    fontFamily: "monospace",
  },

  accuracy: {
    color: "#7c8781",
    fontSize: "10px",
  },

  locationHint: {
    margin: "5px 0 0",
    color: "#7b8580",
    fontSize: "11px",
    lineHeight: 1.5,
  },

  locationButton: {
    border: "none",
    background: "#18221e",
    color: "#fff",
    padding: "11px 14px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "11px",
    fontWeight: 800,
    whiteSpace: "nowrap",
  },

  errorBox: {
    marginTop: "12px",
    padding: "11px 13px",
    background: "#fff3f3",
    border: "1px solid #f0d1d1",
    borderRadius: "8px",
    color: "#b43b3b",
    fontSize: "11px",
    lineHeight: 1.5,
  },

  privacyText: {
    margin: "13px 0 0",
    color: "#929b96",
    fontSize: "10px",
  },

  cartItem: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    padding: "14px 0",
    borderBottom:
      "1px solid #edf1ef",
  },

  productPlaceholder: {
    width: "58px",
    height: "68px",
    borderRadius: "8px",
    background:
      "linear-gradient(145deg,#18221e,#355046)",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "22px",
    fontWeight: 900,
  },

  productInfo: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "5px",
  },

  itemPrice: {
    fontSize: "14px",
  },

  emptyCart: {
    textAlign: "center",
    padding: "30px",
    color: "#7c8580",
  },

  secondaryButton: {
    border: "1px solid #d8dfdb",
    background: "#fff",
    padding: "10px 15px",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: 700,
  },

  summary: {
    position: "sticky",
    top: "20px",
    background:
      "linear-gradient(145deg,#18221e,#263a31)",
    color: "#fff",
    borderRadius: "18px",
    padding: "30px",
    boxShadow:
      "0 20px 55px rgba(24,34,30,0.16)",
  },

  summaryTop: {},

  summaryTitle: {
    margin: "8px 0",
    fontSize: "30px",
    letterSpacing: "-1px",
  },

  summaryText: {
    margin: 0,
    color: "#b9c5bf",
    fontSize: "12px",
    lineHeight: 1.7,
  },

  summaryDivider: {
    height: "1px",
    background: "#42534b",
    margin: "22px 0",
  },

  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "15px",
    color: "#bdc8c2",
    fontSize: "13px",
  },

  free: {
    color: "#78d5ac",
    fontSize: "11px",
  },

  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
  },

  totalRowDiv: {
    display: "flex",
    flexDirection: "column",
  },

  totalRowSpan: {
    fontSize: "9px",
    letterSpacing: "1.5px",
    color: "#8e9c95",
  },

  totalRowSmall: {
    marginTop: "4px",
    color: "#82918a",
    fontSize: "9px",
  },

  totalRowStrong: {
    fontSize: "27px",
  },

  locationStatus: {
    display: "flex",
    gap: "10px",
    alignItems: "flex-start",
    marginTop: "24px",
    padding: "13px",
    borderRadius: "9px",
    fontSize: "11px",
  },

  locationReady: {
    background: "rgba(21,151,101,0.14)",
    color: "#7ed6b0",
  },

  locationNotReady: {
    background: "rgba(255,255,255,0.07)",
    color: "#aebbb4",
  },

  checkoutButton: {
    width: "100%",
    marginTop: "18px",
    border: "none",
    background: "#159765",
    color: "#fff",
    padding: "16px",
    borderRadius: "9px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 900,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
  },

  spinner: {
    width: "13px",
    height: "13px",
    borderRadius: "50%",
    border: "2px solid rgba(255,255,255,.4)",
    borderTopColor: "#fff",
    display: "inline-block",
    animation:
      "vastra-spin 0.8s linear infinite",
  },

  trust: {
    display: "flex",
    justifyContent: "center",
    gap: "7px",
    marginTop: "15px",
    color: "#9eaaa4",
    fontSize: "10px",
  },

  paymentLogos: {
    display: "flex",
    justifyContent: "center",
    gap: "8px",
    marginTop: "17px",
    flexWrap: "wrap",
  },
};

if (
  typeof document !==
    "undefined" &&
  !document.getElementById(
    "vastra-checkout-style"
  )
) {
  const style =
    document.createElement("style");

  style.id =
    "vastra-checkout-style";

  style.innerHTML = `
    @keyframes vastra-spin {
      to {
        transform: rotate(360deg);
      }
    }

    @media (max-width: 850px) {
      .vastra-checkout-grid {
        grid-template-columns: 1fr !important;
      }
    }

    @media (max-width: 600px) {
      .vastra-location-box {
        flex-direction: column !important;
        align-items: stretch !important;
      }

      .vastra-location-button {
        width: 100% !important;
      }
    }
  `;

  document.head.appendChild(style);
}

export default Checkout;