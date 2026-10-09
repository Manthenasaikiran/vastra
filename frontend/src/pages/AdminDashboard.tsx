import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import ProductForm from '../components/ProductForm';
import {
  createDeliveryPartner,
  deleteProduct,
  getAdminOrders,
  getDeliveryPartners,
  getProducts,
  getUsers,
  assignDelivery,
  updateAdminOrderStatus,
} from '../api';

interface Product { id:number; name:string; description:string; price:number; brand:string; stock:number; imageUrl?:string; isActive?:boolean; }
interface Order { id:number; orderNumber?:string; totalAmount:number; status:string; createdAt:string; user?:{name?:string; email?:string; mobile?:string}; deliveryAssignment?:{status:string; deliveryPartner?:{user?:{name?:string}}}; }
interface Partner { id:number; partnerCode:string; status:string; isAvailable:boolean; user?:{name?:string; mobile?:string; email?:string}; }

type Tab = 'overview'|'products'|'orders'|'customers'|'delivery';

const money = (n:number) => `₹${Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0})}`;
const statusClass = (s:string) => s.toLowerCase().replace(/[^a-z]+/g,'-');

const AdminDashboard:React.FC = () => {
  const [tab,setTab] = useState<Tab>('overview');
  const [products,setProducts] = useState<Product[]>([]);
  const [orders,setOrders] = useState<Order[]>([]);
  const [customers,setCustomers] = useState<any[]>([]);
  const [partners,setPartners] = useState<Partner[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [search,setSearch] = useState('');
  const [showProductForm,setShowProductForm] = useState(false);
  const [editing,setEditing] = useState<Product|null>(null);
  const [showPartnerForm,setShowPartnerForm] = useState(false);
  const [partnerForm,setPartnerForm] = useState({name:'',mobile:'',email:'',password:'',vehicleType:'',vehicleNumber:'',licenseNumber:''});
  const [assigning,setAssigning] = useState<number|null>(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [p,o,u,d] = await Promise.allSettled([getProducts({page:1,limit:100}),getAdminOrders(),getUsers(),getDeliveryPartners()]);
      const unwrap=(r:any)=>r?.value?.data;
      const pd=unwrap(p); const od=unwrap(o); const ud=unwrap(u); const dd=unwrap(d);
      setProducts(Array.isArray(pd)?pd:(pd?.products||pd?.data||pd?.items||[]));
      setOrders(Array.isArray(od)?od:(od?.orders||od?.data||od?.items||[]));
      setCustomers(Array.isArray(ud)?ud:(ud?.users||ud?.data||ud?.items||[]));
      setPartners(Array.isArray(dd)?dd:(dd?.partners||dd?.data||dd?.items||[]));
      if ([p,o,u,d].some(x=>x.status==='rejected')) setError('Some operational data could not be loaded. Check that the backend is running and your admin session is valid.');
    } catch(e){ console.error(e); setError('Unable to load the admin workspace.'); }
    finally { setLoading(false); }
  };
  useEffect(()=>{load();},[]);

  const metrics = useMemo(()=>{
    const active=products.filter(p=>p.isActive!==false).length;
    const stock=products.reduce((a,p)=>a+Number(p.stock||0),0);
    const low=products.filter(p=>Number(p.stock||0)>0&&Number(p.stock||0)<=5).length;
    const out=products.filter(p=>Number(p.stock||0)<=0).length;
    const revenue=orders.filter(o=>!['CANCELLED','FAILED'].includes(String(o.status).toUpperCase())).reduce((a,o)=>a+Number(o.totalAmount||0),0);
    const pending=orders.filter(o=>!['DELIVERED','CANCELLED'].includes(String(o.status).toUpperCase())).length;
    return {active,stock,low,out,revenue,pending};
  },[products,orders]);

  const filteredProducts=products.filter(p=>`${p.name} ${p.brand} ${p.description}`.toLowerCase().includes(search.toLowerCase()));
  const filteredOrders=orders.filter(o=>`${o.orderNumber||o.id} ${o.user?.name||''} ${o.status}`.toLowerCase().includes(search.toLowerCase()));
  const filteredCustomers=customers.filter(u=>`${u.name||''} ${u.email||''} ${u.mobile||''}`.toLowerCase().includes(search.toLowerCase()));

  const nav=[['overview','Overview','⌂'],['products','Products','◇'],['orders','Orders','▣'],['customers','Customers','♙'],['delivery','Delivery','↗']] as const;

  const addPartner=async(e:React.FormEvent)=>{
    e.preventDefault();
    try { await createDeliveryPartner(partnerForm); setPartnerForm({name:'',mobile:'',email:'',password:'',vehicleType:'',vehicleNumber:'',licenseNumber:''}); setShowPartnerForm(false); await load(); }
    catch(err){ console.error(err); alert('Unable to create delivery partner.'); }
  };

  const assign=async(orderId:number,partnerId:number)=>{
    try { setAssigning(orderId); await assignDelivery(orderId,partnerId); await load(); }
    catch(err){ console.error(err); alert('Unable to assign this order.'); }
    finally { setAssigning(null); }
  };

  return <Layout showNavbar={false}>
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand"><span className="admin-mark">V</span><div><strong>VASTRA</strong><small>BUSINESS CONSOLE</small></div></div>
        <div className="admin-user"><span className="avatar">A</span><div><strong>Administrator</strong><small>Full access</small></div></div>
        <nav>{nav.map(([key,label,icon])=><button key={key} className={tab===key?'active':''} onClick={()=>{setTab(key);setSearch('');}}><span>{icon}</span>{label}</button>)}</nav>
        <div className="sidebar-foot"><span className="online-dot"/> Systems online</div>
      </aside>

      <section className="admin-content">
        <header className="admin-topbar"><div><span className="crumb">VASTRA / ADMIN</span><h1>{nav.find(n=>n[0]===tab)?.[1] || 'Overview'}</h1></div><div className="top-actions"><button className="ghost-btn" onClick={load}>↻ Refresh</button>{tab==='products'&&<button className="primary-btn" onClick={()=>{setEditing(null);setShowProductForm(true);}}>+ New product</button>}{tab==='delivery'&&<button className="primary-btn" onClick={()=>setShowPartnerForm(true)}>+ Add partner</button>}</div></header>
        {error&&<div className="admin-alert">{error}</div>}
        {loading?<div className="admin-loading"><div className="loader"/><h2>Loading business data</h2><p>Preparing your Vastra command center…</p></div>:
        <>
          {tab==='overview'&&<Overview metrics={metrics} orders={orders} products={products} setTab={setTab}/>}
          {tab==='products'&&<ProductPanel products={filteredProducts} search={search} setSearch={setSearch} onEdit={(p:Product)=>{setEditing(p);setShowProductForm(true)}} onDelete={async(id:number)=>{if(window.confirm('Delete this product?')){await deleteProduct(id);await load();}}}/>} 
          {tab==='orders'&&<OrderPanel orders={filteredOrders} search={search} setSearch={setSearch} partners={partners} assign={assign} assigning={assigning}/>} 
          {tab==='customers'&&<CustomerPanel customers={filteredCustomers} search={search} setSearch={setSearch}/>} 
          {tab==='delivery'&&<DeliveryPanel partners={partners} orders={orders} showForm={showPartnerForm} setShowForm={setShowPartnerForm} form={partnerForm} setForm={setPartnerForm} onSubmit={addPartner}/>} 
        </>}
      </section>
    </div>
    {showProductForm&&<div className="modal-backdrop"><div className="admin-modal"><button className="modal-close" onClick={()=>setShowProductForm(false)}>×</button><ProductForm product={editing as any} onSuccess={()=>{setShowProductForm(false);load();}} onCancel={()=>setShowProductForm(false)}/></div></div>}
  </Layout>;
};

const Overview=({metrics,orders,products,setTab}:any)=><>
  <div className="welcome"><div><span className="eyebrow">OPERATIONS OVERVIEW</span><h2>Your business, at a glance.</h2><p>Monitor catalog health, orders, inventory and fulfilment from one private workspace.</p></div><div className="date-chip">● LIVE OPERATIONS</div></div>
  <div className="metric-grid"><Metric label="Net order value" value={money(metrics.revenue)} note="From current orders" dark/><Metric label="Orders to fulfil" value={metrics.pending} note="Need attention"/><Metric label="Active products" value={metrics.active} note={`${metrics.stock.toLocaleString('en-IN')} units in stock`}/><Metric label="Low / out stock" value={`${metrics.low} / ${metrics.out}`} note="Inventory attention" warning/></div>
  <div className="two-col"><div className="panel"><PanelHead title="Recent orders" action="View all" onClick={()=>setTab('orders')}/>{orders.slice(0,6).map((o:any)=><div className="list-row" key={o.id}><div><strong>#{o.orderNumber||o.id}</strong><span>{o.user?.name||'Customer'} · {new Date(o.createdAt).toLocaleDateString('en-IN')}</span></div><div className="row-right"><strong>{money(o.totalAmount)}</strong><span className={`pill ${statusClass(o.status)}`}>{o.status}</span></div></div>)}{!orders.length&&<Empty text="No orders found."/>}</div><div className="panel"><PanelHead title="Inventory health" action="Manage products" onClick={()=>setTab('products')}/><div className="health"><Health label="Healthy stock" value={products.filter((p:any)=>Number(p.stock)>5).length} total={products.length}/><Health label="Low stock" value={metrics.low} total={products.length}/><Health label="Out of stock" value={metrics.out} total={products.length}/></div></div></div>
</>;
const Metric=({label,value,note,dark,warning}:any)=><div className={`metric ${dark?'dark':''}`}><span>{label}</span><strong className={warning?'warning-text':''}>{value}</strong><small>{note}</small></div>;
const PanelHead=({title,action,onClick}:any)=><div className="panel-head"><h3>{title}</h3>{action&&<button onClick={onClick}>{action} →</button>}</div>;
const Health=({label,value,total}:any)=>{const pct=total?Math.round(value/total*100):0;return <div className="health-row"><div><span>{label}</span><strong>{value}</strong></div><div className="progress"><i style={{width:`${pct}%`}}/></div></div>};
const ProductPanel=({products,search,setSearch,onEdit,onDelete}:any)=><div className="panel"><PanelToolbar title="Product catalog" count={products.length} search={search} setSearch={setSearch} placeholder="Search products, brands…"/><div className="table-wrap"><table><thead><tr><th>Product</th><th>Brand</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>{products.map((p:any)=><tr key={p.id}><td><div className="product-cell">{p.imageUrl?<img src={p.imageUrl} alt=""/>:<div className="product-placeholder">V</div>}<div><strong>{p.name}</strong><span>ID #{p.id}</span></div></div></td><td>{p.brand||'—'}</td><td>{money(p.price)}</td><td>{p.stock}</td><td><span className={`stock ${p.stock<=0?'out':p.stock<=5?'low':'ok'}`}>{p.stock<=0?'Out of stock':p.stock<=5?'Low stock':'Healthy'}</span></td><td><button className="table-action" onClick={()=>onEdit(p)}>Edit</button><button className="table-action danger" onClick={()=>onDelete(p.id)}>Delete</button></td></tr>)}</tbody></table>{!products.length&&<Empty text="No products match your search."/>}</div></div>;
const OrderPanel=({orders,search,setSearch,partners,assign,assigning}:any)=><div className="panel"><PanelToolbar title="Order operations" count={orders.length} search={search} setSearch={setSearch} placeholder="Search order or customer…"/><div className="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Value</th><th>Status</th><th>Delivery partner</th><th>Action</th></tr></thead><tbody>{orders.map((o:any)=><tr key={o.id}><td><strong>#{o.orderNumber||o.id}</strong><span className="muted">{new Date(o.createdAt).toLocaleString('en-IN')}</span></td><td>{o.user?.name||'Customer'}</td><td>{money(o.totalAmount)}</td><td><select className="status-select" value={o.status} onChange={async (e:React.ChangeEvent<HTMLSelectElement>)=>{try{await updateAdminOrderStatus(o.id,e.target.value);window.location.reload();}catch(err){console.error(err);alert('Unable to update order status.')}}}>{['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map((s:string)=><option key={s}>{s}</option>)}</select></td><td>{o.deliveryAssignment?.deliveryPartner?.user?.name||<span className="muted">Unassigned</span>}</td><td>{!o.deliveryAssignment&&partners.length?<select disabled={assigning===o.id} defaultValue="" onChange={(e:React.ChangeEvent<HTMLSelectElement>)=>e.target.value&&assign(o.id,Number(e.target.value))}><option value="">Assign…</option>{partners.filter((p:any)=>p.status==='ACTIVE').map((p:any)=><option value={p.id} key={p.id}>{p.user?.name||p.partnerCode}</option>)}</select>:o.deliveryAssignment?<span className="assigned">Assigned</span>:<span className="muted">Add partner</span>}</td></tr>)}</tbody></table>{!orders.length&&<Empty text="No orders found."/>}</div></div>;
const CustomerPanel=({customers,search,setSearch}:any)=><div className="panel"><PanelToolbar title="Customers" count={customers.length} search={search} setSearch={setSearch} placeholder="Search name, email or mobile…"/><div className="table-wrap"><table><thead><tr><th>Customer</th><th>Mobile</th><th>Email</th><th>Joined</th><th>Status</th></tr></thead><tbody>{customers.map((u:any)=><tr key={u.id}><td><div className="customer-cell"><span>{(u.name||'C').slice(0,1).toUpperCase()}</span><strong>{u.name||'Customer'}</strong></div></td><td>{u.mobile||'—'}</td><td>{u.email||'—'}</td><td>{u.createdAt?new Date(u.createdAt).toLocaleDateString('en-IN'):'—'}</td><td><span className="stock ok">{u.isVerified===false?'Unverified':'Active'}</span></td></tr>)}</tbody></table>{!customers.length&&<Empty text="No customers found."/>}</div></div>;
const DeliveryPanel=({partners,orders,showForm,setShowForm,form,setForm,onSubmit}:any)=><><div className="panel"><PanelHead title="Delivery partners" action="Refresh" onClick={()=>window.location.reload()}/><div className="partner-grid">{partners.map((p:any)=><div className="partner-card" key={p.id}><div className="partner-top"><span className="partner-avatar">{(p.user?.name||'D').slice(0,1).toUpperCase()}</span><div><strong>{p.user?.name||p.partnerCode}</strong><span>{p.partnerCode}</span></div><i className={p.isAvailable?'available-dot':''}/></div><div className="partner-meta"><span>{p.user?.mobile||'No mobile'}</span><span>{p.vehicleNumber||p.vehicleType||'Vehicle not set'}</span></div><div className="partner-footer"><span className={`stock ${p.status==='ACTIVE'?'ok':'out'}`}>{p.status}</span><strong>{orders.filter((o:any)=>o.deliveryAssignment?.deliveryPartner?.id===p.id).length} assignments</strong></div></div>)}{!partners.length&&<Empty text="No delivery partners yet."/>}</div></div>{showForm&&<form className="panel partner-form" onSubmit={onSubmit}><PanelHead title="New delivery partner"/><div className="form-grid">{[['name','Full name'],['mobile','Mobile'],['email','Email'],['password','Temporary password'],['vehicleType','Vehicle type'],['vehicleNumber','Vehicle number'],['licenseNumber','Driving licence']].map(([k,l])=><label key={k}>{l}<input required={['name','mobile','password'].includes(k)} type={k==='email'?'email':k==='password'?'password':'text'} value={(form as any)[k]} onChange={(e:React.ChangeEvent<HTMLInputElement>)=>setForm({...form,[k]:e.target.value})}/></label>)}</div><div className="form-actions"><button type="button" className="ghost-btn" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary-btn">Create partner</button></div></form>}</>;
const PanelToolbar=({title,count,search,setSearch,placeholder}:any)=><div className="panel-toolbar"><div><h3>{title}</h3><span>{count} records</span></div><label className="admin-search">⌕<input value={search} onChange={e=>setSearch(e.target.value)} placeholder={placeholder}/></label></div>;
const Empty=({text}:any)=><div className="empty">{text}</div>;

export default AdminDashboard;
