import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { createCreatorCollection, createCreatorReferral, getCreatorMe, updateCreatorProfile } from '../api';
import '../styles/creator-dashboard.css';

export default function CreatorDashboard() {
  const [data, setData] = useState<any>(null);
  const [bio, setBio] = useState('');
  const [niche, setNiche] = useState('Fashion');
  const [title, setTitle] = useState('');
  const [productIds, setProductIds] = useState('');
  const [message, setMessage] = useState('');
  const load = () => getCreatorMe().then(r => { setData(r.data); setBio(r.data.profile.bio || ''); setNiche(r.data.profile.niche || 'Fashion'); }).catch(() => setMessage('Sign in to access your creator studio.'));
  useEffect(() => { void load(); }, []);
  const save = async () => { await updateCreatorProfile({ bio, niche }); setMessage('Profile saved.'); load(); };
  const collection = async () => { await createCreatorCollection({ title, productIds: productIds.split(',').map(x => Number(x.trim())).filter(Boolean) }); setTitle(''); setProductIds(''); setMessage('Collection published.'); load(); };
  const referral = async () => { const r = await createCreatorReferral({}); await navigator.clipboard?.writeText(`${window.location.origin}/discover?ref=${r.data.referralCode}`); setMessage('Creator referral link copied.'); };
  if (!data) return <Layout showNavbar={false}><main className="creator-shell"><p>{message || 'Loading Creator Studio…'}</p></main></Layout>;
  const m = data.metrics;
  return <Layout showNavbar={false}><main className="creator-shell">
    <header className="creator-hero"><div><p className="creator-eyebrow">VASTRA CREATOR ECONOMY</p><h1>Turn your style<br/><em>into a business.</em></h1><p>Build shoppable collections, grow your audience and earn when your fashion recommendations sell.</p></div><button onClick={referral}>CREATE REFERRAL LINK ↗</button></header>
    {message && <div className="creator-message">✦ {message}</div>}
    <section className="creator-stats"><article><span>FOLLOWERS</span><strong>{m.followers}</strong></article><article><span>POSTS</span><strong>{m.posts}</strong></article><article><span>CLICKS</span><strong>{m.clicks}</strong></article><article><span>EARNED</span><strong>₹{(m.earnedPaise/100).toLocaleString('en-IN')}</strong></article></section>
    <section className="creator-grid"><div className="creator-card"><p className="creator-eyebrow">YOUR PROFILE</p><h2>@{data.profile.handle}</h2><label>Bio<input value={bio} onChange={e=>setBio(e.target.value)} /></label><label>Niche<input value={niche} onChange={e=>setNiche(e.target.value)} /></label><button onClick={save}>SAVE PROFILE</button></div>
      <div className="creator-card"><p className="creator-eyebrow">SHOOPABLE COLLECTION</p><h2>Publish a look</h2><input placeholder="Collection title" value={title} onChange={e=>setTitle(e.target.value)}/><input placeholder="Product IDs: 12, 24, 31" value={productIds} onChange={e=>setProductIds(e.target.value)}/><button disabled={!title} onClick={collection}>PUBLISH COLLECTION</button><small>Products must exist in the Vastra catalogue.</small></div></section>
    <section className="creator-card full"><p className="creator-eyebrow">YOUR COLLECTIONS</p>{data.collections.length ? <div className="collection-grid">{data.collections.map((c:any)=><article key={c.id}><strong>{c.title}</strong><span>{c.productIds.length} products</span></article>)}</div> : <p>No collections yet. Publish your first shoppable look above.</p>}</section>
    <section className="creator-card full"><p className="creator-eyebrow">COMMISSION LEDGER</p>{data.commissions.length ? data.commissions.slice(0,10).map((c:any)=><div className="ledger" key={c.id}><span>{new Date(c.createdAt).toLocaleDateString()}</span><strong>₹{(c.commissionPaise/100).toLocaleString('en-IN')}</strong><small>{c.status}</small></div>) : <p>Your commission activity will appear here after attributed sales.</p>}</section>
  </main></Layout>;
}
