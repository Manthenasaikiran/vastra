import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../api";

type Order = {
  id?: number;
  orderNumber?: string;
  totalAmount?: number;
  subtotalPaise?: number;
  status?: string;
  createdAt?: string;
  payment?: { status?: string; amount?: number; razorpayPaymentId?: string | null };
  orderItems?: Array<{
    id?: number;
    quantity?: number;
    price?: number;
    product?: { name?: string; imageUrl?: string };
    variant?: { size?: string | null; color?: string | null } | null;
  }>;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  };
};

const money = (value: number) =>
  Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

const OrderSuccess: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>((location.state as any)?.order || null);
  const [loading, setLoading] = useState(!order);
  const [error, setError] = useState("");

  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const orderId = params.get("orderId");
  const method = (params.get("method") || "RAZORPAY").toUpperCase();

  useEffect(() => {
    if (!orderId || order) {
      setLoading(false);
      return;
    }

    let active = true;
    API.get(`/orders/${orderId}`)
      .then((response) => {
        if (!active) return;
        setOrder(response.data?.order || response.data?.data || response.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "We could not load the order details.");
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [orderId, order]);

  const displayOrderNumber = order?.orderNumber || (order?.id ? `#${order.id}` : "Your order");
  const total = Number(order?.totalAmount || 0);
  const items = order?.orderItems || [];
  const paymentStatus = String(order?.payment?.status || (method === "COD" ? "SUCCESS" : "SUCCESS")).toUpperCase();

  if (loading) {
    return (
      <Layout>
        <main style={styles.centerPage}><div style={styles.spinner}>V</div><h2>Confirming your order…</h2><p>Please wait while we retrieve your order details.</p></main>
      </Layout>
    );
  }

  if (error || !order) {
    return (
      <Layout>
        <main style={styles.centerPage}>
          <div style={styles.errorIcon}>!</div>
          <h1>Order placed</h1>
          <p>{error || "Your order was placed, but the confirmation details are unavailable."}</p>
          <Link to="/orders" style={styles.primary}>View My Orders</Link>
        </main>
      </Layout>
    );
  }

  return (
    <Layout>
      <main style={styles.page}>
        <section style={styles.hero}>
          <div style={styles.check}>✓</div>
          <p style={styles.eyebrow}>VASTRA / ORDER CONFIRMED</p>
          <h1 style={styles.heroTitle}>Thank you.<br />Your order is confirmed.</h1>
          <p style={styles.subtitle}>
            {method === "COD" ? "Your Cash on Delivery order has been accepted." : "Your payment has been verified successfully."}
          </p>
        </section>

        <section className="vastra-success-card" style={styles.card}>
          <div style={styles.topRow}>
            <div><span style={styles.label}>ORDER NUMBER</span><strong style={styles.orderNumber}>{displayOrderNumber}</strong></div>
            <div style={styles.paid}>{paymentStatus === "SUCCESS" ? "✓ PAID / CONFIRMED" : paymentStatus}</div>
          </div>

          <div style={styles.divider} />

          <div className="vastra-success-summary" style={styles.summaryGrid}>
            <div><span style={styles.label}>TOTAL</span><strong style={styles.amount}>₹{money(total)}</strong></div>
            <div><span style={styles.label}>PAYMENT</span><strong>{method === "COD" ? "Cash on Delivery" : "Razorpay"}</strong></div>
            <div><span style={styles.label}>ITEMS</span><strong>{items.reduce((sum, item) => sum + Number(item.quantity || 1), 0)}</strong></div>
            <div><span style={styles.label}>STATUS</span><strong>{String(order.status || "CONFIRMED").replace(/_/g, " ")}</strong></div>
          </div>

          {items.length > 0 && (
            <>
              <div style={styles.divider} />
              <h2 style={styles.sectionTitle}>Items in your order</h2>
              <div>
                {items.slice(0, 5).map((item, index) => (
                  <div key={item.id || index} style={styles.item}>
                    {item.product?.imageUrl ? <img src={item.product.imageUrl} alt={item.product.name || "Vastra product"} style={styles.image} /> : <div style={styles.imageFallback}>V</div>}
                    <div style={{ flex: 1 }}>
                      <strong>{item.product?.name || "Vastra product"}</strong>
                      <span style={styles.itemMeta}>Qty {item.quantity || 1}{item.variant?.size ? ` · ${item.variant.size}` : ""}{item.variant?.color ? ` · ${item.variant.color}` : ""}</span>
                    </div>
                    <strong>₹{money(Number(item.price || 0) * Number(item.quantity || 1))}</strong>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="vastra-success-actions" style={styles.actions}>
            <button onClick={() => navigate(`/orders/${order.id}/tracking`)} style={styles.primary}>Track Order →</button>
            <Link to="/orders" style={styles.secondary}>View All Orders</Link>
            <Link to="/products" style={styles.secondary}>Continue Shopping</Link>
          </div>
        </section>

        <p style={styles.trust}>Secure checkout · Order confirmation saved to your Vastra account · Delivery updates available in Order Tracking</p>
        <style>{`
          @media (max-width: 720px) {
            .vastra-success-summary { grid-template-columns: repeat(2, 1fr) !important; }
            .vastra-success-card { padding: 22px !important; }
          }
          @media (max-width: 460px) {
            .vastra-success-summary { grid-template-columns: 1fr !important; }
            .vastra-success-actions { flex-direction: column !important; }
          }
        `}</style>
      </main>
    </Layout>
  );
};

const styles: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1040, margin: "0 auto", padding: "56px 20px 80px", color: "#17201c" },
  hero: { textAlign: "center", padding: "20px 0 42px" },
  check: { width: 76, height: 76, borderRadius: "50%", background: "#173f31", color: "#fff", display: "grid", placeItems: "center", margin: "0 auto 22px", fontSize: 38, fontWeight: 800 },
  eyebrow: { letterSpacing: "0.18em", fontSize: 12, fontWeight: 800, color: "#7b817d" },
  heroTitle: { fontSize: 48, lineHeight: 1.05, margin: 0, letterSpacing: "-0.04em" },
  subtitle: { color: "#69716c", fontSize: 17, maxWidth: 620, margin: "18px auto 0", lineHeight: 1.6 },
  card: { background: "#fff", border: "1px solid #e4e9e5", borderRadius: 24, padding: 30, boxShadow: "0 18px 60px rgba(20,40,30,.08)" },
  topRow: { display: "flex", justifyContent: "space-between", gap: 20, alignItems: "center", flexWrap: "wrap" },
  label: { display: "block", color: "#8a918d", fontSize: 10, fontWeight: 800, letterSpacing: "0.14em", marginBottom: 7 },
  orderNumber: { fontSize: 22 },
  paid: { borderRadius: 999, padding: "9px 13px", background: "#edf8f1", color: "#187344", fontSize: 11, fontWeight: 800 },
  divider: { height: 1, background: "#e9edea", margin: "26px 0" },
  summaryGrid: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20 },
  amount: { fontSize: 23 },
  sectionTitle: { fontSize: 18, margin: "0 0 16px" },
  item: { display: "flex", alignItems: "center", gap: 14, padding: "13px 0", borderBottom: "1px solid #f0f2f0" },
  image: { width: 58, height: 68, objectFit: "cover", borderRadius: 10, background: "#f3f5f3" },
  imageFallback: { width: 58, height: 68, borderRadius: 10, background: "#f3f5f3", display: "grid", placeItems: "center", fontWeight: 800, color: "#7a817d" },
  itemMeta: { display: "block", color: "#7a817d", fontSize: 12, marginTop: 5 },
  actions: { display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 },
  primary: { display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "13px 18px", borderRadius: 10, background: "#173f31", color: "#fff", border: 0, textDecoration: "none", fontWeight: 800, cursor: "pointer" },
  secondary: { display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "13px 18px", borderRadius: 10, background: "#f5f7f5", color: "#173f31", textDecoration: "none", fontWeight: 700 },
  trust: { textAlign: "center", color: "#89908c", fontSize: 12, marginTop: 22 },
  centerPage: { minHeight: "65vh", display: "grid", placeItems: "center", alignContent: "center", gap: 10, textAlign: "center", padding: 30, color: "#37423c" },
  spinner: { width: 60, height: 60, borderRadius: "50%", background: "#173f31", color: "#fff", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 800 },
  errorIcon: { width: 60, height: 60, borderRadius: "50%", background: "#f9e9e6", color: "#a13e32", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 800 },
};

export default OrderSuccess;
