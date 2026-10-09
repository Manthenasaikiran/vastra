import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { getPersonalizedHome, sendAiInteraction } from '../api';

export default function PersonalizedHome(){
  const navigate=useNavigate(); const [data,setData]=useState<any>(null); const [loading,setLoading]=useState(true);
  useEffect(()=>{getPersonalizedHome().then(r=>setData(r.data)).finally(()=>setLoading(false))},[]);
  if(loading) return <Layout><main style={{padding:40}}>Building your personal Vastra…</main></Layout>;
  return <Layout><main style={{padding:'36px 5%',background:'#f7f4ef',minHeight:'80vh'}}>
    <header style={{maxWidth:900,marginBottom:36}}><p style={{letterSpacing:2,fontSize:12}}>VASTRA INTELLIGENCE</p><h1 style={{fontSize:'clamp(36px,6vw,72px)',margin:'8px 0'}}>Your Vastra,<br/><em>uniquely yours.</em></h1><p>{data?.subtitle}</p></header>
    {data?.sections?.map((section:any)=><section key={section.key} style={{marginBottom:44}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'end',marginBottom:16}}><h2>{section.title}</h2><span>{section.products?.length||0} picks</span></div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:18}}>{section.products?.map((x:any)=><article key={x.product.id} onClick={()=>{sendAiInteraction({productId:x.product.id,action:'VIEW',context:'PERSONALIZED_HOME'}).catch(()=>{});navigate(`/products/${x.product.id}`)}} style={{cursor:'pointer'}}><div style={{aspectRatio:'3/4',background:'#e9e4dc',overflow:'hidden'}}><img src={x.product.imageUrl||x.product.images?.[0]?.url||'https://via.placeholder.com/500x650?text=Vastra'} alt={x.product.name} style={{width:'100%',height:'100%',objectFit:'cover'}}/></div><p style={{fontSize:11,letterSpacing:1}}>{x.product.brand||'VASTRA'}</p><h3 style={{margin:'5px 0'}}>{x.product.name}</h3><strong>₹{Number(x.product.price||0).toLocaleString('en-IN')}</strong>{x.reasons?.[0]&&<small style={{display:'block',marginTop:7,opacity:.65}}>{x.reasons[0]}</small>}</article>)}</div></section>)}
  </main></Layout>
}
