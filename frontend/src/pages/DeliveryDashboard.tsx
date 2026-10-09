import React, { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import API from "../api";

interface Assignment {
  id: number;
  status: string;
  order?: {
    id: number;
    totalAmount?: number;
    status?: string;
    user?: { name?: string; mobile?: string; email?: string };
    orderItems?: Array<{ quantity: number; product?: { name?: string; imageUrl?: string } }>;
  };
  trackingEvents?: Array<{ status: string; note?: string; createdAt: string }>;
}

const nextAction: Record<string, { label: string; status: string }> = {
  ASSIGNED: { label: "Accept delivery", status: "ACCEPTED" },
  ACCEPTED: { label: "Mark picked up", status: "PICKED_UP" },
  PICKED_UP: { label: "Start delivery", status: "OUT_FOR_DELIVERY" },
  OUT_FOR_DELIVERY: { label: "Mark delivered", status: "DELIVERED" },
};

const statusLabel = (value: string) => value.replaceAll("_", " ");

const DeliveryDashboard: React.FC = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [available, setAvailable] = useState(false);
  const [availabilityBusy, setAvailabilityBusy] = useState(false);

  const loadAssignments = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/delivery/assignments");
      const data = response.data?.assignments ?? response.data?.data ?? response.data;
      setAssignments(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Unable to load your delivery assignments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadAssignments(); }, []);

  const updateStatus = async (assignmentId: number, status: string) => {
    let note: string | undefined;
    if (status === "FAILED") {
      note = window.prompt("Enter the reason for failed delivery:")?.trim() || undefined;
      if (!note) return;
    }
    try {
      setBusyId(assignmentId);
      await API.patch(`/delivery/assignments/${assignmentId}/status`, { status, note });
      await loadAssignments();
    } catch (err: any) {
      window.alert(err?.response?.data?.message || "Unable to update delivery status.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleAvailability = async () => {
    try {
      setAvailabilityBusy(true);
      const next = !available;
      await API.patch("/delivery/availability", { isAvailable: next });
      setAvailable(next);
    } catch (err: any) {
      window.alert(err?.response?.data?.message || "Unable to update availability.");
    } finally {
      setAvailabilityBusy(false);
    }
  };

  const sendLocation = () => {
    if (!navigator.geolocation) {
      window.alert("Location is not supported on this device/browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          await API.patch("/delivery/location", { latitude: coords.latitude, longitude: coords.longitude });
          window.alert("Location updated successfully.");
        } catch (err: any) {
          window.alert(err?.response?.data?.message || "Unable to update location.");
        }
      },
      () => window.alert("Please allow location access to update your delivery location."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  };

  const stats = useMemo(() => ({
    active: assignments.filter((a) => ["ASSIGNED", "ACCEPTED", "PICKED_UP", "OUT_FOR_DELIVERY"].includes(a.status)).length,
    delivered: assignments.filter((a) => a.status === "DELIVERED").length,
    failed: assignments.filter((a) => a.status === "FAILED").length,
  }), [assignments]);

  return (
    <Layout>
      <section className="delivery-dashboard" style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 20, alignItems: "flex-start", flexWrap: "wrap", marginBottom: 24 }}>
          <div>
            <p style={{ margin: 0, color: "#777", fontSize: 12, letterSpacing: 2 }}>VASTRA LOGISTICS</p>
            <h1 style={{ margin: "6px 0", fontSize: 34 }}>Delivery Partner</h1>
            <p style={{ margin: 0, color: "#666" }}>Manage assigned orders, delivery status and location from one place.</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button onClick={toggleAvailability} disabled={availabilityBusy} style={{ border: "1px solid #ddd", borderRadius: 10, padding: "11px 15px", background: available ? "#111" : "#fff", color: available ? "#fff" : "#111", fontWeight: 700 }}>
              {availabilityBusy ? "Updating..." : available ? "● Available" : "○ Offline"}
            </button>
            <button onClick={sendLocation} style={{ border: "1px solid #ddd", borderRadius: 10, padding: "11px 15px", background: "#fff", fontWeight: 700 }}>Update location</button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginBottom: 26 }}>
          {[["Active", stats.active], ["Delivered", stats.delivered], ["Failed", stats.failed]].map(([label, value]) => (
            <div key={String(label)} style={{ border: "1px solid #eee", borderRadius: 14, padding: 18, background: "#fff" }}>
              <div style={{ color: "#777", fontSize: 13 }}>{label}</div><strong style={{ display: "block", fontSize: 28, marginTop: 5 }}>{value}</strong>
            </div>
          ))}
        </div>

        {error && <div style={{ padding: 14, background: "#fff1f1", color: "#b42318", borderRadius: 10, marginBottom: 20 }}>{error}</div>}

        {loading ? <p>Loading assignments...</p> : assignments.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", border: "1px solid #eee", borderRadius: 14, background: "#fff" }}>
            <h2>No deliveries assigned</h2><p style={{ color: "#777" }}>New assignments from Vastra will appear here.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 18 }}>
            {assignments.map((assignment) => {
              const action = nextAction[assignment.status];
              const order = assignment.order;
              return (
                <article key={assignment.id} style={{ border: "1px solid #e9e9e9", borderRadius: 16, padding: 22, background: "#fff" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                    <div><strong>Order #{order?.id ?? "—"}</strong><div style={{ marginTop: 7, color: "#555" }}>{order?.user?.name || "Customer"}</div>{order?.user?.mobile && <div style={{ marginTop: 4, color: "#777" }}>{order.user.mobile}</div>}</div>
                    <span style={{ padding: "7px 12px", borderRadius: 999, background: "#f2f2f2", fontWeight: 700, fontSize: 12 }}>{statusLabel(assignment.status)}</span>
                  </div>
                  <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #eee" }}>
                    {order?.orderItems?.slice(0, 3).map((item, index) => <div key={`${assignment.id}-${index}`} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, color: "#444" }}><span>{item.product?.name || "Product"}</span><span>×{item.quantity}</span></div>)}
                  </div>
                  <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
                    {action && <button disabled={busyId === assignment.id} onClick={() => void updateStatus(assignment.id, action.status)} style={{ flex: 1, minWidth: 180, border: 0, borderRadius: 10, padding: "13px 16px", background: "#111", color: "#fff", fontWeight: 700 }}>{busyId === assignment.id ? "Updating..." : action.label}</button>}
                    {(["PICKED_UP", "OUT_FOR_DELIVERY"].includes(assignment.status)) && <button disabled={busyId === assignment.id} onClick={() => void updateStatus(assignment.id, "FAILED")} style={{ border: "1px solid #ddd", borderRadius: 10, padding: "13px 16px", background: "#fff", fontWeight: 700 }}>Report failed delivery</button>}
                  </div>
                  {assignment.trackingEvents?.length ? <div style={{ marginTop: 18, color: "#666", fontSize: 12 }}>Latest update: {statusLabel(assignment.trackingEvents[assignment.trackingEvents.length - 1].status)}</div> : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </Layout>
  );
};

export default DeliveryDashboard;
