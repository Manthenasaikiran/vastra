import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  getCart,
  getRole,
  getUnreadNotificationCount,
  logout,
} from "../api";
import "../styles/navbar.css";
import { getVastraPreferences, initVastraPreferences, navTranslations, VastraLanguage } from "../preferences";

interface NavbarProps {
  onLogout?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [language, setLanguage] = useState<VastraLanguage>((getVastraPreferences().language || "English") as VastraLanguage);

  const role = getRole();
  const isAdmin = role === "ADMIN";
  const isDeliveryPartner = role === "DELIVERY_PARTNER";
  const isCustomer = !isAdmin && !isDeliveryPartner;
  const homePath = isAdmin ? "/admin" : isDeliveryPartner ? "/delivery" : "/home";
  const tr = navTranslations[language] || navTranslations.English;

  useEffect(() => {
    initVastraPreferences();
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onPreferences = () => {
      const next = getVastraPreferences().language || "English";
      setLanguage(next as VastraLanguage);
    };
    window.addEventListener("vastra-preferences-changed", onPreferences);
    return () => window.removeEventListener("vastra-preferences-changed", onPreferences);
  }, []);

  useEffect(() => {
    if (!isCustomer || !localStorage.getItem("token")) return;

    let mounted = true;
    Promise.allSettled([getCart(), getUnreadNotificationCount()]).then(([cartResult, notificationResult]) => {
      if (!mounted) return;
      if (cartResult.status === "fulfilled") {
        const data: any = cartResult.value.data;
        const items = Array.isArray(data) ? data : data?.items || data?.cart?.items || data?.data || [];
        setCartCount(Array.isArray(items) ? items.reduce((sum: number, item: any) => sum + Number(item.quantity || 0), 0) : 0);
      }
      if (notificationResult.status === "fulfilled") {
        setUnreadCount(Number(notificationResult.value.data?.count ?? notificationResult.value.data?.unreadCount ?? 0));
      }
    });

    return () => { mounted = false; };
  }, [isCustomer, location.pathname]);

  const handleLogout = () => {
    logout();
    sessionStorage.clear();
    onLogout?.();
    navigate("/login", { replace: true });
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="site-brand" to={homePath} aria-label="Vastra home">
          <span className="site-brand-mark">V</span>
          <span><strong>VASTRA</strong><small>WEAR YOUR STORY</small></span>
        </Link>

        <nav className={`site-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
          {isCustomer && <Link className={isActive("/home") ? "active" : ""} to="/home">{tr.Home}</Link>}
          {isCustomer && <Link className={isActive("/products") ? "active" : ""} to="/products">{tr.Shop}</Link>}
          {isCustomer && <Link className={isActive("/wishlist") ? "active" : ""} to="/wishlist">{tr.Wishlist}</Link>}
          {isCustomer && <Link className={isActive("/orders") ? "active" : ""} to="/orders">{tr.Orders}</Link>}
          {isCustomer && <Link className={isActive("/returns") ? "active" : ""} to="/returns">{tr.Returns}</Link>}
          {isAdmin && <Link className={isActive("/admin") ? "active" : ""} to="/admin">{tr.Operations}</Link>}
          {isDeliveryPartner && <Link className={isActive("/delivery") ? "active" : ""} to="/delivery">{tr.Deliveries}</Link>}
        </nav>

        <div className="site-actions">
          {isCustomer && (
            <button className="nav-icon" onClick={() => navigate("/products")} aria-label="Search products">⌕</button>
          )}
          {isCustomer && (
            <button className="nav-icon nav-badge" onClick={() => navigate("/notifications")} aria-label="Notifications">
              ♢{unreadCount > 0 && <span>{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </button>
          )}
          {isCustomer && (
            <button className="nav-icon nav-badge" onClick={() => navigate("/cart")} aria-label="Shopping bag">
              ♧{cartCount > 0 && <span>{cartCount > 99 ? "99+" : cartCount}</span>}
            </button>
          )}
          {isCustomer && <button className="account-nav" onClick={() => navigate("/profile")}>{tr.Account}</button>}
          {(isAdmin || isDeliveryPartner) && <span className="role-chip">{isAdmin ? "ADMIN" : "DELIVERY"}</span>}
          <button className="logout-nav" onClick={handleLogout}>{tr.Logout}</button>
          <button className="menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle navigation" aria-expanded={menuOpen}>☰</button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
