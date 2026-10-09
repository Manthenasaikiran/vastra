import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../api';

export default function Intelligence(){
 const [data,setData]=useState<any>(); const [occasion,setOccasion]=useState(''); const [budget,setBudget]=useState('');
 const load=()=>api.get('/intelligence/feed').then(r=>setData(r.data));
 useEffect(()=>{load()},[]);
 const context=()=>api.post('/intelligence/context',{occasion,budget:budget?Number(budget):undefined}).then(load);
 return <Layout><main style={{padding:'36px 5%',background:'#f7f4ef',minHeight:'80vh'}}>
  <header style={{maxWidth:1000,marginBottom:30}}><p style={{letterSpacing:2,fontSize:12}}>VASTRA REAL-TIME INTELLIGENCE</p><h1 style={{fontSize:'clamp(38px,6vw,72px)',margin:'8px 0'}}>Your fashion,<br/><em>right now.</em></h1><p>Vastra continuously adapts recommendations to your behavior, preferences and current intent.</p></header>
  <section style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:36}}><input value={occasion} onChange={e=>setOccasion(e.target.value)} placeholder="Occasion: wedding, office…" style={{padding:14,minWidth:220}}/><input value={budget} onChange={e=>setBudget(e.target.value)} placeholder="Budget ₹" inputMode="numeric" style={{padding:14,width:130}}/><button onClick={context} style={{padding:'14px 22px'}}>Update my moment</button></section>
  {data?.sections?.map((s:any)=><section key={s.key} style={{marginBottom:42}}><h2>{s.title}</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:18}}>{s.products.map((x:any)=><article key={x.product.id} style={{background:'#fff',padding:10}}><div style={{aspectRatio:'3/4',background:'#eee'}}><img src={x.product.imageUrl||x.product.images?.[0]?.url||''} alt={x.product.name} style={{width:'100%',height:'100%',objectFit:'cover'}}/></div><small>{x.product.brand}</small><h3>{x.product.name}</h3><b>₹{Number(x.product.price).toLocaleString('en-IN')}</b></article>)}</div></section>)}
 </main></Layout>
}
