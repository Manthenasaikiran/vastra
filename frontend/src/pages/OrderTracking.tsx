import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import { getOrder, getOrderTracking, requestReturn } from "../api";
import "../styles/order-tracking.css";

interface TrackingEvent { id?: number; status: string; note?: string | null; latitude?: number | string | null; longitude?: number | string | null; createdAt: string; }
interface TrackingData { orderId: number; status: string; assignment?: { id: number; status: string; deliveryPartner?: { user?: { name?: string; mobile?: string } }; trackingEvents?: TrackingEvent[] } | null; }
interface Order { id: number; orderNumber?: string; status?: string; totalAmount?: number; subtotalPaise?: number; shippingAddress?: { fullName?: string; phone?: string; addressLine1?: string; addressLine2?: string | null; city?: string; state?: string; postalCode?: string; country?: string }; orderItems?: Array<{ id: number; quantity: number; price: number; product?: { name?: string; imageUrl?: string } }>; }

const labels: Record<string,string> = { ASSIGNED:"Assigned", ACCEPTED:"Accepted", PICKED_UP:"Picked up", OUT_FOR_DELIVERY:"Out for delivery", DELIVERED:"Delivered", FAILED:"Delivery failed", CANCELLED:"Cancelled" };
const orderLabels: Record<string,string> = { PENDING:"Order placed", PAID:"Payment confirmed", CONFIRMED:"Confirmed", PROCESSING:"Preparing", SHIPPED:"Shipped", DELIVERED:"Delivered", CANCELLED:"Cancelled" };

const money=(v:number)=>`₹${Number(v||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2})}`;

export default function OrderTracking(){
  const { id }=useParams(); const navigate=useNavigate(); const orderId=Number(id);
  const [order,setOrder]=useState<Order|null>(null); const [tracking,setTracking]=useState<TrackingData|null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  const [returnOpen,setReturnOpen]=useState(false); const [reason,setReason]=useState(""),[details,setDetails]=useState(""),[returnBusy,setReturnBusy]=useState(false),[returnMessage,setReturnMessage]=useState("");
  const load=useCallback(async()=>{ try { setLoading(true); setError(""); const [o,t]=await Promise.all([getOrder(orderId),getOrderTracking(orderId)]); setOrder(o.data?.order||o.data); setTracking(t.data); } catch(e:any){ if(e?.response?.status===401){navigate('/login',{replace:true});return;} setError(e?.response?.data?.message||"Unable to load this order."); } finally{setLoading(false);} },[orderId,navigate]);
  useEffect(()=>{ if(!Number.isInteger(orderId)||orderId<=0){setError("Invalid order.");setLoading(false);return;} load(); },[orderId,load]);
  const events=useMemo(()=>tracking?.assignment?.trackingEvents||[],[tracking]);
  const status=String(order?.status||tracking?.status||"PENDING").toUpperCase();
  const canReturn=status==="DELIVERED";
  const submitReturn=async(e:React.FormEvent)=>{e.preventDefault();if(!reason.trim())return;try{setReturnBusy(true);setReturnMessage("");await requestReturn(orderId,reason,details);setReturnMessage("Return request submitted successfully.");setReturnOpen(false);}catch(e:any){setReturnMessage(e?.response?.data?.message||"Unable to submit return request.");}finally{setReturnBusy(false);}};
  if(loading)return <Layout><main className="tracking-page"><div className="tracking-loading">Loading your order…</div></main></Layout>;
  if(error)return <Layout><main className="tracking-page"><div className="tracking-error">{error}<br/><Link to="/orders">Back to orders</Link></div></main></Layout>;
  if(!order)return null;
  return <Layout><main className="tracking-page">
    <div className="tracking-top"><div><Link className="back-link" to="/orders">← My orders</Link><h1>Track your order</h1><p>{order.orderNumber||`Order #${order.id}`} · {orderLabels[status]||status}</p></div><button className="refresh-btn" onClick={load}>Refresh</button></div>
    {returnMessage&&<div className="tracking-message">{returnMessage}</div>}
    <section className="tracking-grid">
      <div className="tracking-card timeline-card"><div className="card-title">Delivery timeline</div>
        <div className="timeline">
          <div className={`timeline-item ${status!=="CANCELLED"?"done":""}`}><span className="timeline-dot"/><div><strong>Order placed</strong><small>Your order was received</small></div></div>
          {events.map((ev,i)=><div className={`timeline-item ${i===events.length-1?"current":"done"}`} key={ev.id||`${ev.createdAt}-${i}`}><span className="timeline-dot"/><div><strong>{labels[ev.status]||ev.status}</strong><small>{new Date(ev.createdAt).toLocaleString("en-IN")}{ev.note?` · ${ev.note}`:""}</small></div></div>)}
          {events.length===0&&<p className="muted">Delivery tracking will appear here once your order is assigned.</p>}
        </div>
      </div>
      <div className="tracking-card"><div className="card-title">Order summary</div><div className="summary-total">{money(order.totalAmount||((order.subtotalPaise||0)/100))}</div><div className="summary-line"><span>Status</span><strong>{orderLabels[status]||status}</strong></div><div className="summary-line"><span>Items</span><strong>{order.orderItems?.reduce((n,i)=>n+i.quantity,0)||0}</strong></div>
        {order.orderItems?.slice(0,4).map(item=><div className="mini-product" key={item.id}><img src={item.product?.imageUrl||"https://via.placeholder.com/80x90?text=V"} alt=""/><div><strong>{item.product?.name||"Product"}</strong><span>Qty {item.quantity}</span></div></div>)}
      </div>
      <div className="tracking-card"><div className="card-title">Delivery address</div><div className="address-block"><strong>{order.shippingAddress?.fullName}</strong><span>{order.shippingAddress?.phone}</span><span>{order.shippingAddress?.addressLine1}{order.shippingAddress?.addressLine2?`, ${order.shippingAddress.addressLine2}`:""}</span><span>{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}</span><span>{order.shippingAddress?.country||"India"}</span></div>
        {tracking?.assignment?.deliveryPartner?.user?.name&&<div className="partner-box"><span>Delivery partner</span><strong>{tracking.assignment.deliveryPartner.user.name}</strong>{tracking.assignment.deliveryPartner.user.mobile&&<span>{tracking.assignment.deliveryPartner.user.mobile}</span>}</div>}
      </div>
    </section>
    <div className="tracking-actions">{canReturn&&<button className="outline-btn" onClick={()=>setReturnOpen(true)}>Request a return</button>}<Link className="dark-btn" to="/orders">Back to orders</Link></div>
    {returnOpen&&<div className="modal-backdrop"><form className="return-modal" onSubmit={submitReturn}><button type="button" className="modal-close" onClick={()=>setReturnOpen(false)}>×</button><h2>Request a return</h2><p>Tell us why you want to return this order.</p><label>Reason<select value={reason} onChange={e=>setReason(e.target.value)} required><option value="">Select a reason</option><option>Size or fit issue</option><option>Wrong item received</option><option>Damaged or defective</option><option>Item not as described</option><option>Changed my mind</option><option>Other</option></select></label><label>Details<textarea value={details} onChange={e=>setDetails(e.target.value)} placeholder="Optional details" rows={4}/></label><button className="dark-btn" disabled={returnBusy}>{returnBusy?"Submitting…":"Submit return request"}</button></form></div>}
  </main></Layout>;
}
