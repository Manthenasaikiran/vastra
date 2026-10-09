import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API, { getAiDailyFeed, sendAiInteraction } from "../api";
import "../styles/home.css";

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  brand?: string;
  stock?: number;
  imageUrl?: string;
}

const categories = [
  ["Women", "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=800&q=85", "WOMEN"],
  ["Men", "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=800&q=85", "MEN"],
  ["Kids", "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=800&q=85", "KIDS"],
  ["Dresses", "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=85", ""],
  ["Shirts", "https://images.unsplash.com/photo-1603252110481-7ba873bf42ab?auto=format&fit=crop&w=800&q=85", ""],
  ["Denim", "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=85", ""],
];

const collections = [
  {
    eyebrow: "WOMEN",
    title: "Quiet luxury,\nmade effortless.",
    image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=85",
  },
  {
    eyebrow: "MEN",
    title: "Modern classics.\nEvery single day.",
    image: "https://images.unsplash.com/photo-1610652492500-ded49ceeb378?auto=format&fit=crop&w=1200&q=85",
  },
];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dailyFeed, setDailyFeed] = useState<Product[]>([]);
  const [dailySubtitle, setDailySubtitle] = useState("");

  useEffect(() => {
    let mounted = true;
    API.get("/products", { params: { page: 1, limit: 8 } })
      .then((response) => {
        const data = response.data?.products || response.data?.data || response.data;
        if (mounted && Array.isArray(data)) setProducts(data);
      })
      .catch((error) => console.error("Unable to load products", error))
      .finally(() => mounted && setLoading(false));
    if (localStorage.getItem("token")) {
      getAiDailyFeed().then((response) => {
        if (!mounted) return;
        const data = response.data;
        if (Array.isArray(data?.products)) {
          setDailyFeed(data.products);
          setDailySubtitle(data.subtitle || "Personalized for you.");
        }
      }).catch(() => {});
    }
    return () => { mounted = false; };
  }, []);

  const featuredProducts = useMemo(() => products.slice(0, 8), [products]);
  const goProducts = () => navigate(search.trim() ? `/products?search=${encodeURIComponent(search.trim())}` : "/products");

  return (
    <Layout showNavbar={false}>
      <div className="vastra-storefront">
        <div className="store-promo">
          <span>FREE SHIPPING ON ORDERS OVER ₹999</span>
          <span className="promo-dot">•</span>
          <span>EASY 7-DAY RETURNS</span>
          <span className="promo-dot">•</span>
          <span>SECURE PAYMENTS</span>
        </div>

        <header className="store-header">
          <button className="brand" onClick={() => navigate("/home")} aria-label="Vastra home">
            <span>VASTRA</span>
            <small>WEAR YOUR STORY</small>
          </button>

          <nav className="main-nav" aria-label="Primary navigation">
            <button onClick={() => navigate("/products?audience=MEN")}>MEN</button>
            <button onClick={() => navigate("/products?audience=WOMEN")}>WOMEN</button>
            <button onClick={() => navigate("/products?audience=KIDS")}>KIDS</button>
            <button onClick={() => navigate("/products")}>NEW IN</button>
            <button onClick={() => navigate("/products")}>COLLECTIONS</button>
            <button className="nav-sale" onClick={() => navigate("/products")}>SALE</button>
          </nav>

          <div className="header-actions-premium">
            <button className="icon-button search-mobile" onClick={() => document.getElementById("store-search")?.focus()} aria-label="Search">⌕</button>
            <button className="icon-button" onClick={() => navigate("/wishlist")} aria-label="Wishlist">♡</button>
            <button className="icon-button bag-button" onClick={() => navigate("/cart")} aria-label="Bag">▢</button>
            <button className="account-link" onClick={() => navigate("/profile")}>ACCOUNT</button>
          </div>
        </header>

        <div className="search-strip">
          <span>⌕</span>
          <input
            id="store-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && goProducts()}
            placeholder="Search styles, brands, categories..."
            aria-label="Search products"
          />
          <button onClick={goProducts}>SEARCH</button>
        </div>

        <section className="hero-editorial">
          <div className="hero-copy">
            <p className="eyebrow">THE NEW VASTRA EDIT · 2026</p>
            <h1>Dress like<br /><em>you mean it.</em></h1>
            <p className="hero-description">Refined everyday pieces, considered essentials and statement styles curated for your next chapter.</p>
            <div className="hero-actions">
              <button className="button-dark" onClick={() => navigate("/ai")}>✨ STYLE ME WITH VASTRA AI <span>→</span></button>
              <button className="button-quiet" onClick={goProducts}>SHOP NEW IN</button>
            </div>
            <div className="hero-proof">
              <span><strong>50K+</strong> styles</span>
              <span><strong>4.8/5</strong> customer rating</span>
              <span><strong>7 days</strong> easy returns</span>
            </div>
          </div>
          <div className="hero-visual">
            <img src="https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1600&q=90" alt="Vastra new season fashion" />
            <div className="hero-label"><small>NEW SEASON</small><strong>UP TO 40% OFF</strong><span>SELECTED STYLES</span></div>
          </div>
        </section>

        <section className="ai-launch-strip">
          <div><p className="eyebrow">NEW · VASTRA INTELLIGENCE</p><h2>Stop scrolling.<br/><em>Start styling.</em></h2><p>Build a complete outfit from a simple request, preview your wardrobe and save your next look.</p></div>
          <div className="ai-launch-actions"><button onClick={() => navigate("/ai")}>✨ STYLE ME</button><button onClick={() => navigate("/ai")}>🪞 TRY IT ON</button><button onClick={() => navigate("/ai")}>👗 MY WARDROBE</button><button onClick={() => navigate("/for-you")}>🎯 FOR YOU</button></div>
        </section>

        {dailyFeed.length > 0 && (
          <section className="content-section" style={{ background: "#f5f1eb", borderTop: "1px solid #e6dfd5", borderBottom: "1px solid #e6dfd5" }}>
            <div className="section-topline">
              <div><p className="eyebrow">YOUR DAILY EDIT</p><h2>Picked for you</h2><small>{dailySubtitle}</small></div>
              <button onClick={() => navigate("/ai")}>OPEN STYLE STUDIO <span>→</span></button>
            </div>
            <div className="product-grid-premium">
              {dailyFeed.slice(0, 6).map((product) => (
                <article className="premium-product" key={`daily-${product.id}`} onClick={() => { sendAiInteraction({ productId: product.id, action: "VIEW", context: "DAILY_FEED" }).catch(() => {}); navigate(`/products/${product.id}`); }}>
                  <div className="product-photo">
                    <img src={product.imageUrl || "https://via.placeholder.com/700x900?text=Vastra"} alt={product.name} loading="lazy" />
                    <button aria-label={`Save ${product.name}`} onClick={(e) => { e.stopPropagation(); sendAiInteraction({ productId: product.id, action: "SAVE", context: "DAILY_FEED" }).catch(() => {}); }}>♡</button>
                  </div>
                  <div className="premium-product-info"><p>{product.brand || "VASTRA"}</p><h3>{product.name}</h3><div><strong>₹{Number(product.price || 0).toLocaleString("en-IN")}</strong><span>AI PICK</span></div></div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="trust-row" aria-label="Vastra services">
          <div><span>01</span><strong>AUTHENTIC STYLE</strong><small>Curated fashion, made for you</small></div>
          <div><span>02</span><strong>SECURE CHECKOUT</strong><small>Trusted payment experience</small></div>
          <div><span>03</span><strong>EASY RETURNS</strong><small>Simple 7-day returns</small></div>
          <div><span>04</span><strong>DELIVERED WITH CARE</strong><small>Across India</small></div>
        </section>

        <section className="content-section">
          <div className="section-topline"><div><p className="eyebrow">EXPLORE</p><h2>Shop by category</h2></div><button onClick={goProducts}>VIEW ALL <span>→</span></button></div>
          <div className="category-grid-premium">
            {categories.map(([name, image, audience]) => (
              <button key={name} className="category-tile" onClick={() => navigate(audience ? `/products?audience=${audience}` : "/products")}>
                <img src={image} alt={name} loading="lazy" />
                <span>{name}</span><b>SHOP →</b>
              </button>
            ))}
          </div>
        </section>

        <section className="content-section">
          <div className="section-topline"><div><p className="eyebrow">THE EDIT</p><h2>Curated for you</h2></div></div>
          <div className="collection-grid">
            {collections.map((collection) => (
              <button key={collection.eyebrow} className="collection-card" onClick={goProducts}>
                <img src={collection.image} alt={collection.eyebrow} loading="lazy" />
                <div><p>{collection.eyebrow}</p><h3>{collection.title.split("\n").map((line) => <React.Fragment key={line}>{line}<br /></React.Fragment>)}</h3><span>DISCOVER →</span></div>
              </button>
            ))}
          </div>
        </section>

        <section className="content-section featured-section">
          <div className="section-topline">
            <div><p className="eyebrow">MOST WANTED</p><h2>Trending now</h2></div>
            <button onClick={goProducts}>SHOP ALL <span>→</span></button>
          </div>
          {loading ? <div className="product-skeleton-grid">{Array.from({ length: 4 }).map((_, i) => <div className="product-skeleton" key={i} />)}</div> : featuredProducts.length ? (
            <div className="product-grid-premium">
              {featuredProducts.map((product) => (
                <article className="premium-product" key={product.id} onClick={() => navigate(`/products/${product.id}`)}>
                  <div className="product-photo">
                    <img src={product.imageUrl || "https://via.placeholder.com/700x900?text=Vastra"} alt={product.name} loading="lazy" />
                    <button aria-label={`Wishlist ${product.name}`} onClick={(e) => { e.stopPropagation(); navigate("/wishlist"); }}>♡</button>
                    {product.stock !== undefined && product.stock < 5 && <span className="stock-badge">LOW STOCK</span>}
                  </div>
                  <div className="premium-product-info">
                    <p>{product.brand || "VASTRA"}</p>
                    <h3>{product.name}</h3>
                    <div><strong>₹{Number(product.price || 0).toLocaleString("en-IN")}</strong><span>★★★★★</span></div>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="empty-products">New styles are arriving soon. <button onClick={goProducts}>Explore the collection →</button></div>}
        </section>

        <section className="newsletter">
          <div><p className="eyebrow">STAY IN THE STORY</p><h2>First access to<br /><em>what's next.</em></h2><p>New drops, private edits and considered offers — delivered without the noise.</p></div>
          <div className="newsletter-form"><input placeholder="Your email address" type="email" aria-label="Email address" /><button>JOIN VASTRA →</button><small>By subscribing, you agree to receive Vastra updates.</small></div>
        </section>

        <footer className="store-footer">
          <div><div className="footer-brand">VASTRA</div><p>Wear your story.</p></div>
          <div><strong>SHOP</strong><button onClick={goProducts}>New In</button><button onClick={() => navigate("/products?audience=WOMEN")}>Women</button><button onClick={() => navigate("/products?audience=MEN")}>Men</button><button onClick={() => navigate("/products?audience=KIDS")}>Kids</button></div>
          <div><strong>HELP</strong><button onClick={() => navigate("/orders")}>Track Order</button><button onClick={() => navigate("/profile")}>Account</button><button onClick={() => navigate("/products")}>Support</button></div>
          <div><strong>VASTRA</strong><p>Premium fashion for<br />everyday stories.</p></div>
        </footer>
      </div>
    </Layout>
  );
};

export default Home;
