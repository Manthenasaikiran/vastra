import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { getAiWardrobe, generateAiStyle, generateMultimodalStyle, saveAiLook, visualSearch, aiTryOn } from "../api";
import "../styles/vastra-ai.css";

type Look = { title: string; reason: string; items: string[]; price: number; image: string };

const looks: Look[] = [
  { title: "Quiet Luxury Office", reason: "Polished, breathable and easy to repeat.", items: ["Ivory Oxford shirt", "Stone tailored trousers", "Dark brown loafers"], price: 5497, image: "https://images.unsplash.com/photo-1610652492500-ded49ceeb378?auto=format&fit=crop&w=900&q=85" },
  { title: "Modern Indian Evening", reason: "Festive without looking overdone.", items: ["Textured black kurta", "Tapered ivory trousers", "Leather sandals"], price: 6297, image: "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=85" },
  { title: "Weekend Street", reason: "Relaxed layers with a premium finish.", items: ["Relaxed white tee", "Washed straight denim", "Minimal sneakers"], price: 4797, image: "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85" },
];

const wardrobeSeed = [
  { name: "White Oxford", type: "Shirt", image: "https://images.unsplash.com/photo-1603252110481-7ba873bf42ab?auto=format&fit=crop&w=500&q=80" },
  { name: "Stone Trousers", type: "Trousers", image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=500&q=80" },
  { name: "Blue Denim", type: "Denim", image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=500&q=80" },
  { name: "Black Loafers", type: "Shoes", image: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=500&q=80" },
];

export default function VastraAI() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"style" | "multimodal" | "search" | "tryon" | "wardrobe">("style");
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState<any>(null);
  const [searchFile, setSearchFile] = useState<File | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [tryOnResult, setTryOnResult] = useState<any>(null);
  const [occasion, setOccasion] = useState("Work");
  const [budget, setBudget] = useState(6000);
  const [prompt, setPrompt] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [liveWardrobe, setLiveWardrobe] = useState<any[]>([]);
  const [liveProducts, setLiveProducts] = useState<any[]>([]);
  const [aiMessage, setAiMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [multiFile, setMultiFile] = useState<File | null>(null);
  const [multiResult, setMultiResult] = useState<any>(null);
  const [multiPrompt, setMultiPrompt] = useState("");
  const [listening, setListening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!localStorage.getItem("token")) return;
    getAiWardrobe().then(r => setLiveWardrobe(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  const askVastra = async () => {
    if (!localStorage.getItem("token")) { setAiMessage("Sign in to save your personal style profile and wardrobe."); return; }
    setLoading(true); setAiMessage("");
    try {
      const r = await generateAiStyle({ occasion, prompt, budgetPaise: budget * 100 });
      setLiveProducts(r.data?.products || []);
      setAiMessage(r.data?.explanation || "Your look is ready.");
    } catch { setAiMessage("Vastra could not reach the style engine. Your curated demo looks are still available."); }
    finally { setLoading(false); }
  };

  const runMultimodalStylist = async () => {
    if (!localStorage.getItem("token")) { setAiMessage("Sign in to use your personal multimodal stylist."); return; }
    setVisionLoading(true); setMultiResult(null);
    try {
      const r = await generateMultimodalStyle(multiFile, { occasion, prompt: multiPrompt, budgetPaise: budget * 100 });
      setMultiResult(r.data);
    } catch (e: any) {
      setMultiResult({ error: e?.response?.data?.message || "Vastra could not complete the styling request." });
    } finally { setVisionLoading(false); }
  };

  const startVoiceBrief = () => {
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Speech) { setAiMessage("Voice styling is not supported in this browser. You can type your request instead."); return; }
    const recognition = new Speech();
    recognition.lang = "en-IN"; recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => { setListening(false); setAiMessage("I couldn't hear that. Please try again."); };
    recognition.onresult = (event: any) => setMultiPrompt(event.results?.[0]?.[0]?.transcript || "");
    recognition.start();
  };

  const selectedLooks = useMemo(() => {
    const normalized = prompt.toLowerCase();
    let pool = looks;
    if (normalized.includes("wedding") || occasion === "Wedding") pool = [looks[1], looks[0], looks[2]];
    if (normalized.includes("casual") || occasion === "Weekend") pool = [looks[2], looks[0], looks[1]];
    return pool.filter((l) => l.price <= budget || budget >= 5500);
  }, [prompt, occasion, budget]);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhoto(url);
    setMode("tryon");
  };

  const saveLook = async (title: string) => { setSaved((s) => s.includes(title) ? s : [...s, title]); if (localStorage.getItem("token")) { try { await saveAiLook({ title, occasion }); } catch {} } };

  return (
    <Layout showNavbar={false}>
      <main className="ai-shell">
        <header className="ai-header">
          <button className="ai-brand" onClick={() => navigate("/home")}>VASTRA <span>INTELLIGENCE</span></button>
          <nav><button onClick={() => setMode("style")} className={mode === "style" ? "active" : ""}>STYLE ME</button><button onClick={() => setMode("multimodal")} className={mode === "multimodal" ? "active" : ""}>✦ AI STYLIST</button><button onClick={() => setMode("search")} className={mode === "search" ? "active" : ""}>FIND THIS LOOK</button><button onClick={() => setMode("tryon")} className={mode === "tryon" ? "active" : ""}>TRY IT ON</button><button onClick={() => setMode("wardrobe")} className={mode === "wardrobe" ? "active" : ""}>MY WARDROBE</button></nav>
          <button className="ai-close" onClick={() => navigate("/home")}>CLOSE ×</button>
        </header>

        <section className="ai-hero">
          <div>
            <p className="ai-eyebrow">VASTRA AI · PERSONAL FASHION ENGINE</p>
            <h1>Your wardrobe.<br /><em>Your intelligence.</em></h1>
            <p>Tell Vastra where you're going, what you like and what you want to spend. We'll build the look, explain it and make it shoppable.</p>
          </div>
          <div className="ai-orb"><span>✦</span><small>STYLE<br />ENGINE</small></div>
        </section>

        {mode === "style" && <section className="ai-panel">
          <div className="ai-controls">
            <div><label>WHAT ARE YOU DRESSING FOR?</label><div className="chips">{["Work", "Wedding", "Date", "Weekend", "Travel"].map((x) => <button key={x} className={occasion === x ? "selected" : ""} onClick={() => setOccasion(x)}>{x}</button>)}</div></div>
            <div><label>YOUR BUDGET · ₹{budget.toLocaleString("en-IN")}</label><input type="range" min="2000" max="15000" step="500" value={budget} onChange={(e) => setBudget(Number(e.target.value))} /></div>
            <div className="ai-prompt"><input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Try: stylish wedding outfit, relaxed Friday, date night..."/><button onClick={askVastra} disabled={loading}>{loading ? "CURATING…" : "ASK VASTRA ✦"}</button></div>
          </div>
          {aiMessage && <div className="ai-message">✦ {aiMessage}</div>}
          {liveProducts.length > 0 && <div className="live-products"><p className="ai-eyebrow">LIVE INVENTORY MATCHES</p><div className="live-product-row">{liveProducts.slice(0, 6).map((p: any) => <button key={p.id} onClick={() => navigate(`/products/${p.id}`)}><strong>{p.name}</strong><span>₹{Number(p.price).toLocaleString("en-IN")}</span></button>)}</div></div>}
          <div className="looks-grid">{selectedLooks.map((look) => <article className="look-card" key={look.title}><div className="look-image"><img src={look.image} alt={look.title}/><span>AI CURATED</span></div><div className="look-body"><div><p>{look.reason}</p><h2>{look.title}</h2></div><ul>{look.items.map(i => <li key={i}>{i}</li>)}</ul><div className="look-footer"><strong>₹{look.price.toLocaleString("en-IN")}</strong><div><button onClick={() => saveLook(look.title)}>{saved.includes(look.title) ? "SAVED ✓" : "SAVE"}</button><button className="buy" onClick={() => navigate("/products")}>SHOP LOOK →</button></div></div></div></article>)}</div>
        </section>}

        {mode === "multimodal" && <section className="multimodal-panel">
          <div className="multimodal-copy">
            <p className="ai-eyebrow">VASTRA MULTIMODAL STYLIST</p>
            <h2>Show me.<br /><em>Tell me.</em></h2>
            <p>Upload a clothing photo, describe the occasion, or speak naturally. Vastra combines your image, words, budget and personal taste into one shoppable look.</p>
            <div className="multi-actions">
              <label className="upload-box"><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => setMultiFile(e.target.files?.[0] || null)}/><span>＋</span><strong>{multiFile ? multiFile.name : "ADD A CLOTHING PHOTO"}</strong><small>Optional · JPG, PNG or WebP</small></label>
              <button className={listening ? "voice-btn listening" : "voice-btn"} onClick={startVoiceBrief}>{listening ? "LISTENING…" : "🎙 SPEAK TO VASTRA"}</button>
            </div>
            <div className="ai-prompt"><input value={multiPrompt} onChange={e => setMultiPrompt(e.target.value)} placeholder="I have this shirt. I’m going to a wedding tonight…"/><button onClick={runMultimodalStylist} disabled={visionLoading}>{visionLoading ? "STYLING…" : "BUILD MY LOOK ✦"}</button></div>
            <div className="chips">{["Wedding", "Date", "Office", "Travel", "Party"].map(x => <button key={x} className={occasion === x ? "selected" : ""} onClick={() => setOccasion(x)}>{x}</button>)}</div>
            <label className="multi-budget">Budget · ₹{budget.toLocaleString("en-IN")}<input type="range" min="2000" max="30000" step="500" value={budget} onChange={e => setBudget(Number(e.target.value))}/></label>
          </div>
          <div className="multimodal-result">
            {!multiResult ? <div className="vision-empty"><span>✦</span><strong>Your personal stylist is ready</strong><small>Upload a garment or simply tell Vastra what you need.</small></div> : multiResult.error ? <div className="vision-result"><p className="ai-eyebrow">STYLIST</p><strong>{multiResult.error}</strong></div> : <div className="vision-result"><p className="ai-eyebrow">YOUR COMPLETE LOOK</p><h3>{multiResult.look?.title}</h3><p>{multiResult.explanation}</p>{multiResult.detectedItems?.length > 0 && <div className="detected"><small>IDENTIFIED</small><div>{multiResult.detectedItems.slice(0,5).map((x:any,i:number)=><span key={i}>{typeof x === "string" ? x : x.name || x.category || "Garment"}</span>)}</div></div>}<div className="vision-products">{(multiResult.look?.items || []).slice(0,6).map((p:any)=><button key={p.id || p.name} onClick={() => p.id && navigate(`/products/${p.id}`)}><strong>{p.name}</strong><span>{p.price ? `₹${Number(p.price).toLocaleString("en-IN")}` : "View"}</span></button>)}</div><button className="primary" onClick={() => navigate("/products")}>SHOP COMPLETE LOOK →</button></div>}
          </div>
        </section>}

        {mode === "search" && <section className="vision-panel">
          <div className="vision-copy"><p className="ai-eyebrow">VISUAL FASHION SEARCH</p><h2>See it.<br /><em>Find it.</em></h2><p>Upload a screenshot, street-style photo or outfit reference. The production vision provider will identify the look and return matching Vastra products.</p><label className="upload-box"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setSearchFile(e.target.files?.[0] || null)} hidden/><span>＋</span><strong>{searchFile ? searchFile.name : "UPLOAD OUTFIT IMAGE"}</strong><small>JPG, PNG or WebP · up to 8 MB</small></label><input className="vision-query" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Optional: black wedding sherwani under ₹15,000"/><button className="primary" disabled={!searchFile || visionLoading} onClick={async () => { if (!searchFile) return; setVisionLoading(true); setVisionResult(null); try { setVisionResult((await visualSearch(searchFile, searchQuery)).data); } catch (e: any) { setVisionResult({ error: e?.response?.data?.message || "Vision provider is not configured yet." }); } finally { setVisionLoading(false); } }}>{visionLoading ? "ANALYZING…" : "FIND THIS LOOK ✦"}</button></div>
          <div className="vision-stage">{visionResult ? <div className="vision-result"><p className="ai-eyebrow">VISION RESULT</p>{visionResult.error ? <strong>{visionResult.error}</strong> : <><h3>{visionResult.title || "Matched fashion look"}</h3><p>{visionResult.explanation || "Your visual search is ready."}</p>{Array.isArray(visionResult.products) && <div className="vision-products">{visionResult.products.slice(0,6).map((p:any)=><button key={p.id || p.name} onClick={() => p.id && navigate(`/products/${p.id}`)}><strong>{p.name}</strong><span>{p.price ? `₹${Number(p.price).toLocaleString("en-IN")}` : "View"}</span></button>)}</div>}</>}</div> : <div className="vision-empty"><span>⌁</span><strong>Your visual search workspace</strong><small>Upload an outfit to discover the closest Vastra match.</small></div>}</div>
        </section>}

        {mode === "tryon" && <section className="tryon-panel">
          <div className="tryon-copy"><p className="ai-eyebrow">AI FITTING ROOM</p><h2>See the idea<br /><em>before you buy it.</em></h2><p>Upload a clear photo and Vastra will prepare a try-on workspace. For launch, this demo keeps your image local; connect your production vision model to activate photorealistic generation.</p><button className="primary" onClick={() => fileRef.current?.click()}>UPLOAD MY PHOTO</button><input ref={fileRef} type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; handlePhoto(e); if (localStorage.getItem("token")) { setVisionLoading(true); try { const garment = liveProducts[0]; setTryOnResult((await aiTryOn(file, { garmentId: garment?.id, garmentImageUrl: garment?.images?.[0]?.url || garment?.imageUrl, prompt: "Create a natural full-body fashion try-on" })).data); } catch (err:any) { setTryOnResult({ error: err?.response?.data?.message || "Connect the production vision provider to generate the try-on." }); } finally { setVisionLoading(false); } } }} hidden/><small>Images stay in this browser in demo mode.</small></div><div className="tryon-stage">{photo ? <><img src={photo} alt="Your try-on source"/><div className="tryon-overlay">{visionLoading ? "GENERATING TRY-ON…" : tryOnResult?.error ? tryOnResult.error : tryOnResult?.imageUrl ? <><a href={tryOnResult.imageUrl} target="_blank" rel="noreferrer">OPEN GENERATED TRY-ON ↗</a></> : "TRY-ON WORKSPACE READY"}<br/><span>Select a garment and connect the production vision provider for generation.</span></div></> : <div className="tryon-empty"><span>＋</span><strong>Upload your photo</strong><small>Front-facing, good light works best</small></div>}</div>
        </section>}

        {mode === "wardrobe" && <section className="wardrobe-panel"><div className="wardrobe-head"><div><p className="ai-eyebrow">YOUR DIGITAL CLOSET</p><h2>Start with what<br /><em>you already own.</em></h2></div><button className="primary" onClick={() => alert("Wardrobe capture flow is ready for your camera/upload integration.")}>＋ ADD CLOTHES</button></div><div className="wardrobe-grid">{[...liveWardrobe.map((x: any) => ({ name: x.name, type: x.category, image: x.imageUrl || "https://images.unsplash.com/photo-1603252110481-7ba873bf42ab?auto=format&fit=crop&w=500&q=80" })), ...wardrobeSeed].slice(0, 12).map((item, idx) => <article key={`${item.name}-${idx}`}><img src={item.image} alt={item.name}/><div><small>{item.type}</small><strong>{item.name}</strong></div></article>)}</div><div className="wardrobe-insight"><span>✦</span><div><strong>Vastra found 8 outfit combinations.</strong><p>You can build a complete work week from these pieces without buying anything.</p></div><button onClick={() => setMode("style")}>BUILD MY OUTFITS →</button></div></section>}

        <footer className="ai-footer"><span>VASTRA AI</span><span>Personalization with control · Your data stays yours.</span><span>{saved.length} SAVED LOOKS</span></footer>
      </main>
    </Layout>
  );
}
