import React, {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import API from "../api";
import { applyVastraAppearance, applyVastraLanguage } from "../preferences";

// =====================================================
// TYPES
// =====================================================

interface User {
  id?: number | string;
  name?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  role?: string;
  avatar?: string;
  image?: string;
  createdAt?: string;
}

interface Order {
  id?: number;
  totalAmount?: number;
  status?: string;
  createdAt?: string;
}

// =====================================================
// PROFILE
// =====================================================

const Profile: React.FC = () => {
  const navigate = useNavigate();

  const [user, setUser] =
    useState<User | null>(null);

  const [orders, setOrders] =
    useState<Order[]>([]);

  const [loading, setLoading] =
    useState(true);

  // ===================================================
  // PREFERENCES
  // ===================================================

  const [notifications, setNotifications] =
    useState(true);

  const [orderUpdates, setOrderUpdates] =
    useState(true);

  const [marketing, setMarketing] =
    useState(false);

  const [locationEnabled, setLocationEnabled] =
    useState(true);

  const [language, setLanguage] =
    useState("English");

  const [currency, setCurrency] =
    useState("INR");

  const [appearance, setAppearance] =
    useState("Light");

  const handleLanguageChange = (value: string) => {
    setLanguage(value);
    applyVastraLanguage(value as any);
  };

  const handleAppearanceChange = (value: string) => {
    setAppearance(value);
    applyVastraAppearance(value as any);
  };

  const [saved, setSaved] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState(false);

  // ===================================================
  // LOAD PROFILE
  // ===================================================

  useEffect(() => {
    loadProfile();
    loadPreferences();
  }, []);

  // ===================================================
  // LOAD USER + ORDERS
  // ===================================================

  const loadProfile = async () => {
    try {
      setLoading(true);

      // -----------------------------------------------
      // LOCAL USER
      // -----------------------------------------------

      const possibleKeys = [
        "user",
        "currentUser",
        "userData",
        "profile",
      ];

      let storedUser: User | null = null;

      for (const key of possibleKeys) {
        const value =
          localStorage.getItem(key);

        if (!value) continue;

        try {
          const parsed =
            JSON.parse(value);

          if (parsed) {
            storedUser =
              parsed?.user ||
              parsed?.data ||
              parsed;

            break;
          }
        } catch {
          // Ignore invalid JSON
        }
      }

      // -----------------------------------------------
      // API PROFILE
      // -----------------------------------------------

      try {
        // The backend exposes the customer profile at /users/:id.
        // /users/profile is not a real route and is interpreted as an
        // :id value, which correctly results in 403 for a customer.
        const profileId = storedUser?.id;

        if (profileId === undefined || profileId === null || profileId === "") {
          throw new Error("No authenticated user id is available.");
        }

        const response =
          await API.get(
            `/users/${encodeURIComponent(String(profileId))}`
          );

        const apiUser =
          response.data?.user ||
          response.data?.data ||
          response.data;

        if (apiUser) {
          storedUser = apiUser;

          localStorage.setItem(
            "user",
            JSON.stringify(apiUser)
          );
        }
      } catch {
        console.log(
          "Profile API unavailable. Using local profile."
        );
      }

      // -----------------------------------------------
      // FALLBACK
      // -----------------------------------------------

      if (!storedUser) {
        storedUser = {
          name: "Vastra Customer",
          email: "",
        };
      }

      setUser(storedUser);

      // -----------------------------------------------
      // ORDERS
      // -----------------------------------------------

      try {
        // Customers are intentionally restricted from GET /orders (admin-only).
        // Their own orders are available through GET /orders/mine.
        const orderResponse =
          await API.get("/orders/mine");

        const orderData =
          orderResponse.data?.orders ||
          orderResponse.data?.data ||
          orderResponse.data;

        if (Array.isArray(orderData)) {
          setOrders(orderData);
        }
      } catch {
        console.log(
          "Unable to load order statistics."
        );
      }
    } catch (error) {
      console.error(
        "Profile loading error:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // LOAD PREFERENCES
  // ===================================================

  const loadPreferences = () => {
    const stored =
      localStorage.getItem(
        "vastraSettings"
      );

    if (!stored) return;

    try {
      const settings =
        JSON.parse(stored);

      setNotifications(
        settings.notifications ?? true
      );

      setOrderUpdates(
        settings.orderUpdates ?? true
      );

      setMarketing(
        settings.marketing ?? false
      );

      setLocationEnabled(
        settings.location ?? true
      );

      setLanguage(
        settings.language ??
          "English"
      );

      setCurrency(
        settings.currency ??
          "INR"
      );

      setAppearance(
        settings.appearance ??
          "Light"
      );
    } catch (error) {
      console.error(
        "Unable to load preferences",
        error
      );
    }
  };

  // ===================================================
  // SAVE PREFERENCES
  // ===================================================

  const savePreferences = () => {
    const settings = {
      notifications,
      orderUpdates,
      marketing,
      location:
        locationEnabled,
      language,
      currency,
      appearance,
    };

    localStorage.setItem(
      "vastraSettings",
      JSON.stringify(settings)
    );

    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2500);
  };

  // ===================================================
  // LIVE LOCATION
  // ===================================================

  const handleLocationToggle =
    () => {
      if (locationEnabled) {
        setLocationEnabled(false);

        localStorage.removeItem(
          "checkoutLocation"
        );

        return;
      }

      if (
        typeof navigator ===
        "undefined" ||
        !navigator.geolocation
      ) {
        alert(
          "Live location is not supported by your browser."
        );

        return;
      }

      setLocationLoading(true);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude:
              position.coords.latitude,

            longitude:
              position.coords.longitude,

            accuracy:
              position.coords.accuracy,

            updatedAt:
              new Date().toISOString(),
          };

          localStorage.setItem(
            "checkoutLocation",
            JSON.stringify(location)
          );

          setLocationEnabled(true);
          setLocationLoading(false);

          alert(
            "Live location enabled for delivery."
          );
        },
        (error) => {
          console.error(
            "Location error:",
            error
          );

          setLocationLoading(false);

          if (
            error.code ===
            error.PERMISSION_DENIED
          ) {
            alert(
              "Location permission was denied. Please allow location access in your browser."
            );
          } else {
            alert(
              "Unable to get your current location."
            );
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    };

  // ===================================================
  // USER INFORMATION
  // ===================================================

  const displayName =
    user?.name?.trim() ||
    "Vastra Customer";

  const displayEmail =
    user?.email?.trim() ||
    "Email not added";

  const displayPhone =
    user?.phone?.trim() ||
    user?.mobile?.trim() ||
    "Phone not added";

  // ===================================================
  // INITIALS
  // ===================================================

  const initials = useMemo(() => {
    const parts =
      displayName
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!parts.length) {
      return "V";
    }

    if (parts.length === 1) {
      return parts[0]
        .substring(0, 1)
        .toUpperCase();
    }

    return (
      parts[0][0] +
      parts[parts.length - 1][0]
    ).toUpperCase();
  }, [displayName]);

  // ===================================================
  // ORDER STATISTICS
  // ===================================================

  const totalOrders =
    orders.length;

  const deliveredOrders =
    orders.filter(
      (order) =>
        String(order.status)
          .toUpperCase() ===
        "DELIVERED"
    ).length;

  const activeOrders =
    orders.filter((order) => {
      const status =
        String(order.status)
          .toUpperCase();

      return (
        status !== "DELIVERED" &&
        status !== "CANCELLED"
      );
    }).length;

  const totalSpend =
    orders.reduce(
      (sum, order) =>
        sum +
        Number(
          order.totalAmount || 0
        ),
      0
    );

  // ===================================================
  // MEMBERSHIP
  // ===================================================

  const membership = useMemo(() => {
    if (totalSpend >= 100000) {
      return {
        name: "VASTRA ELITE",
        description:
          "Exclusive premium member",
        icon: "✦",
      };
    }

    if (totalSpend >= 50000) {
      return {
        name: "VASTRA SIGNATURE",
        description:
          "Signature member benefits",
        icon: "◆",
      };
    }

    if (totalSpend >= 10000) {
      return {
        name: "VASTRA PRIVILEGE",
        description:
          "Privilege member",
        icon: "◇",
      };
    }

    return {
      name: "VASTRA MEMBER",
      description:
        "Welcome to the Vastra family",
      icon: "✦",
    };
  }, [totalSpend]);

  // ===================================================
  // MEMBER SINCE
  // ===================================================

  const memberSince = useMemo(() => {
    if (!user?.createdAt) {
      return "2026";
    }

    const date =
      new Date(user.createdAt);

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "2026";
    }

    return date
      .getFullYear()
      .toString();
  }, [user]);

  // ===================================================
  // MONEY
  // ===================================================

  const formatMoney = (
    amount: number
  ) => {
    return amount.toLocaleString(
      "en-IN",
      {
        maximumFractionDigits: 0,
      }
    );
  };

  // ===================================================
  // CLEAR DATA
  // ===================================================

  const clearSavedData = () => {
    const confirmed =
      window.confirm(
        "Clear your saved Vastra preferences and delivery location?"
      );

    if (!confirmed) return;

    localStorage.removeItem(
      "vastraSettings"
    );

    localStorage.removeItem(
      "checkoutLocation"
    );

    localStorage.removeItem(
      "amount"
    );

    setNotifications(true);
    setOrderUpdates(true);
    setMarketing(false);
    setLocationEnabled(true);
    setLanguage("English");
    setCurrency("INR");
    setAppearance("Light");
    applyVastraLanguage("English");
    applyVastraAppearance("Light");

    alert(
      "Saved preferences cleared successfully."
    );
  };

  // ===================================================
  // LOGOUT
  // ===================================================

  const handleLogout = () => {
    const confirmed =
      window.confirm(
        "Are you sure you want to logout?"
      );

    if (!confirmed) return;

    const keysToRemove = [
      "token",
      "accessToken",
      "authToken",
      "user",
      "currentUser",
      "userData",
      "profile",
      "orderId",
    ];

    keysToRemove.forEach((key) =>
      localStorage.removeItem(key)
    );

    navigate("/login", {
      replace: true,
    });
  };

  // ===================================================
  // TOGGLE
  // ===================================================

  const Toggle = ({
    enabled,
    onChange,
  }: {
    enabled: boolean;
    onChange: () => void;
  }) => {
    return (
      <button
        type="button"
        onClick={onChange}
        style={{
          ...styles.toggle,
          background: enabled
            ? "#159765"
            : "#d7ddd9",
        }}
      >
        <span
          style={{
            ...styles.toggleCircle,
            transform: enabled
              ? "translateX(21px)"
              : "translateX(2px)",
          }}
        />
      </button>
    );
  };

  // ===================================================
  // LOADING
  // ===================================================

  if (loading) {
    return (
      <Layout>
        <div style={styles.loadingPage}>
          <div style={styles.loadingLogo}>
            V
          </div>

          <div style={styles.loadingLine} />

          <h2>
            Preparing your Vastra profile
          </h2>

          <p>
            Creating your personal
            fashion space...
          </p>
        </div>
      </Layout>
    );
  }

  // ===================================================
  // PAGE
  // ===================================================

  return (
    <Layout>
      <div style={styles.page}>

        {/* =================================================
            HERO
        ================================================= */}

        <section style={styles.hero}>
          <div style={styles.heroContent}>
            <p style={styles.eyebrow}>
              VASTRA / MY ACCOUNT
            </p>

            <h1 style={styles.heroTitle}>
              Your style.
              <br />
              Your Vastra.
            </h1>

            <p style={styles.heroDescription}>
              A personal space for your
              orders, preferences and
              fashion journey.
            </p>
          </div>

          <div style={styles.heroBadge}>
            <div style={styles.heroBadgeIcon}>
              {membership.icon}
            </div>

            <div>
              <span style={styles.heroBadgeLabel}>
                YOUR MEMBERSHIP
              </span>

              <strong style={styles.heroBadgeTitle}>
                {membership.name}
              </strong>

              <small style={styles.heroBadgeText}>
                {membership.description}
              </small>
            </div>
          </div>
        </section>

        {/* =================================================
            PROFILE CARD
        ================================================= */}

        <section style={styles.profileCard}>
          <div style={styles.profileLeft}>
            <div style={styles.avatarWrapper}>
              {user?.avatar ||
              user?.image ? (
                <img
                  src={
                    user.avatar ||
                    user.image
                  }
                  alt={displayName}
                  style={styles.avatarImage}
                />
              ) : (
                <div style={styles.avatar}>
                  {initials}
                </div>
              )}

              <div style={styles.onlineDot} />
            </div>

            <div style={styles.profileInfo}>
              <p style={styles.profileLabel}>
                VASTRA MEMBER
              </p>

              <h2 style={styles.profileName}>
                {displayName}
              </h2>

              <p style={styles.profileEmail}>
                {displayEmail}
              </p>

              <p style={styles.profilePhone}>
                {displayPhone}
              </p>

              <div style={styles.memberMeta}>
                <span>
                  ✦ {membership.name}
                </span>

                <span>
                  Member since {memberSince}
                </span>
              </div>
            </div>
          </div>

          <div style={styles.profileActions}>
            <button
              onClick={() =>
                navigate("/orders")
              }
              style={styles.outlineButton}
            >
              View Orders
              <span>→</span>
            </button>

            <button
              onClick={() =>
                navigate("/wishlist")
              }
              style={styles.outlineButton}
            >
              Wishlist
              <span>♡</span>
            </button>
          </div>
        </section>

        {/* =================================================
            STATISTICS
        ================================================= */}

        <section style={styles.statsGrid}>
          <StatCard
            icon="◇"
            label="TOTAL ORDERS"
            value={String(totalOrders)}
            description="Fashion purchases"
          />

          <StatCard
            icon="✓"
            label="DELIVERED"
            value={String(deliveredOrders)}
            description="Successfully received"
          />

          <StatCard
            icon="◷"
            label="ACTIVE ORDERS"
            value={String(activeOrders)}
            description="Currently in progress"
          />

          <div
            style={{
              ...styles.statCard,
              ...styles.spendCard,
            }}
          >
            <div style={styles.statIcon}>
              ₹
            </div>

            <div>
              <span style={styles.statLabel}>
                TOTAL SPEND
              </span>

              <strong style={styles.statValue}>
                ₹{formatMoney(totalSpend)}
              </strong>

              <small style={styles.statDescription}>
                Your Vastra journey
              </small>
            </div>
          </div>
        </section>

        {/* =================================================
            MAIN PROFILE + MEMBERSHIP
        ================================================= */}

        <div style={styles.contentGrid}>

          {/* PERSONAL INFORMATION */}

          <section style={styles.sectionCard}>
            <div style={styles.sectionHeader}>
              <div>
                <p style={styles.sectionEyebrow}>
                  ACCOUNT
                </p>

                <h2 style={styles.sectionTitle}>
                  Personal Information
                </h2>
              </div>

              <div style={styles.sectionNumber}>
                01
              </div>
            </div>

            <div style={styles.infoGrid}>
              <InfoItem
                icon="◉"
                label="FULL NAME"
                value={displayName}
              />

              <InfoItem
                icon="@"
                label="EMAIL ADDRESS"
                value={displayEmail}
              />

              <InfoItem
                icon="☎"
                label="PHONE NUMBER"
                value={displayPhone}
              />

              <InfoItem
                icon="♢"
                label="ACCOUNT TYPE"
                value={
                  user?.role
                    ? user.role.toUpperCase()
                    : "CUSTOMER"
                }
              />
            </div>

            <button
              onClick={() =>
                navigate("/profile/edit")
              }
              style={styles.editButton}
            >
              Edit Profile
              <span>→</span>
            </button>
          </section>

          {/* MEMBERSHIP */}

          <section style={styles.membershipCard}>
            <div style={styles.membershipTop}>
              <p style={styles.membershipEyebrow}>
                VASTRA PRIVILEGE
              </p>

              <div style={styles.membershipSymbol}>
                {membership.icon}
              </div>
            </div>

            <h2 style={styles.membershipTitle}>
              {membership.name}
            </h2>

            <p style={styles.membershipDescription}>
              Your personal fashion
              experience with Vastra.
              Enjoy curated collections,
              exclusive access and
              premium service.
            </p>

            <div style={styles.membershipDivider} />

            <MembershipBenefit
              title="Exclusive Collections"
              description="Discover new styles before everyone else."
            />

            <MembershipBenefit
              title="Priority Experience"
              description="Premium support for every purchase."
            />

            <MembershipBenefit
              title="Style First"
              description="Fashion designed around your journey."
            />
          </section>
        </div>

        {/* =================================================
            SHOPPING PREFERENCES
        ================================================= */}

        <section style={styles.settingsCard}>

          <div style={styles.settingsHeader}>
            <div style={styles.settingsIcon}>
              ✦
            </div>

            <div>
              <p style={styles.sectionEyebrow}>
                PERSONALIZATION
              </p>

              <h2 style={styles.settingsTitle}>
                Shopping Experience
              </h2>

              <p style={styles.settingsSubtitle}>
                Make Vastra feel more personal to you.
              </p>
            </div>
          </div>

          <div style={styles.settingsRows}>

            <SettingRow
              icon="🔔"
              title="Push Notifications"
              description="Receive important updates from Vastra."
              right={
                <Toggle
                  enabled={notifications}
                  onChange={() =>
                    setNotifications(
                      !notifications
                    )
                  }
                />
              }
            />

            <SettingRow
              icon="📦"
              title="Order Updates"
              description="Get shipping and delivery notifications."
              right={
                <Toggle
                  enabled={orderUpdates}
                  onChange={() =>
                    setOrderUpdates(
                      !orderUpdates
                    )
                  }
                />
              }
            />

            
             <SettingRow
  icon="✦"
  title="Fashion & Offers"
  description="Receive new collection and promotional updates."
  right={
    <Toggle
      enabled={marketing}
      onChange={() =>
        setMarketing(!marketing)
      }
    />
  }
/>
          </div>
        </section>

        {/* =================================================
            DELIVERY + PREFERENCES
        ================================================= */}

        <div style={styles.preferenceGrid}>

          {/* DELIVERY */}

          <section style={styles.preferenceCard}>

            <div style={styles.preferenceHeader}>
              <div style={styles.preferenceIcon}>
                📍
              </div>

              <div>
                <p style={styles.sectionEyebrow}>
                  DELIVERY
                </p>

                <h2 style={styles.preferenceTitle}>
                  Location
                </h2>
              </div>
            </div>

            <div style={styles.locationBox}>
              <div>
                <strong>
                  Use live location
                </strong>

                <span>
                  Improve delivery accuracy
                </span>
              </div>

              {locationLoading ? (
                <span style={styles.locationLoading}>
                  Locating...
                </span>
              ) : (
                <Toggle
                  enabled={locationEnabled}
                  onChange={
                    handleLocationToggle
                  }
                />
              )}
            </div>

            <div style={styles.locationNote}>
              <span>✓</span>

              <p>
                Your location is used only
                when required for delivery.
              </p>
            </div>

            <button
              onClick={() =>
                navigate("/checkout")
              }
              style={styles.smallActionButton}
            >
              Manage Delivery →
            </button>
          </section>

          {/* SHOPPING PREFERENCES */}

          <section style={styles.preferenceCard}>

            <div style={styles.preferenceHeader}>
              <div style={styles.preferenceIcon}>
                ⚙
              </div>

              <div>
                <p style={styles.sectionEyebrow}>
                  PREFERENCES
                </p>

                <h2 style={styles.preferenceTitle}>
                  Shopping Settings
                </h2>
              </div>
            </div>

            <PreferenceSelect
              label="Language"
              value={language}
              onChange={handleLanguageChange}
              options={[
                "English",
                "Hindi",
                "Telugu",
              ]}
            />

            <PreferenceSelect
              label="Currency"
              value={currency}
              onChange={setCurrency}
              options={[
                "INR",
                "USD",
                "EUR",
              ]}
            />

            <PreferenceSelect
              label="Appearance"
              value={appearance}
              onChange={handleAppearanceChange}
              options={[
                "Light",
                "Dark",
                "System",
              ]}
            />
          </section>
        </div>

        {/* =================================================
            SAVE PREFERENCES
        ================================================= */}

        <section style={styles.saveCard}>

          <div>
            <p style={styles.saveEyebrow}>
              VASTRA PREFERENCES
            </p>

            <h3 style={styles.saveTitle}>
              Keep your experience personal.
            </h3>

            <p style={styles.saveText}>
              Save your notification, delivery
              and shopping preferences.
            </p>
          </div>

          <button
            onClick={savePreferences}
            style={styles.saveButton}
          >
            {saved
              ? "✓ Preferences Saved"
              : "Save Preferences →"}
          </button>
        </section>

        {/* =================================================
            QUICK ACTIONS
        ================================================= */}

        <section style={styles.quickSection}>

          <div style={styles.sectionHeader}>
            <div>
              <p style={styles.sectionEyebrow}>
                EXPLORE
              </p>

              <h2 style={styles.sectionTitle}>
                Your Vastra Experience
              </h2>
            </div>
          </div>

          <div style={styles.quickGrid}>

            <QuickCard
              icon="◇"
              title="My Orders"
              description="Track every purchase"
              onClick={() =>
                navigate("/orders")
              }
            />

            <QuickCard
              icon="♡"
              title="Wishlist"
              description="Your saved styles"
              onClick={() =>
                navigate("/wishlist")
              }
            />

            <QuickCard
              icon="✦"
              title="Discover Fashion"
              description="Explore the collection"
              onClick={() =>
                navigate("/products")
              }
            />

            <QuickCard
              icon="₹"
              title="Payments"
              description="Manage your payments"
              onClick={() =>
                navigate("/payment")
              }
            />
          </div>
        </section>

        {/* =================================================
            SECURITY + DATA
        ================================================= */}

        <section style={styles.securityCard}>

          <div style={styles.securityLeft}>

            <div style={styles.securityIcon}>
              🔒
            </div>

            <div>
              <p style={styles.sectionEyebrow}>
                PRIVACY & SECURITY
              </p>

              <h2 style={styles.securityTitle}>
                Your account is protected
              </h2>

              <p style={styles.securityText}>
                Keep your Vastra account secure
                and manage your saved information.
              </p>
            </div>

          </div>

          <div style={styles.securityActions}>

            <button
              onClick={() =>
                navigate("/profile/edit")
              }
              style={styles.securityButton}
            >
              Account Security
            </button>

            <button
              onClick={clearSavedData}
              style={styles.clearButton}
            >
              Clear Saved Data
            </button>
          </div>
        </section>

        {/* =================================================
            BRAND
        ================================================= */}

        <section style={styles.brandBanner}>

          <div style={styles.brandMark}>
            V
          </div>

          <div style={styles.brandStatement}>
            <p>
              THE VASTRA PHILOSOPHY
            </p>

            <h2>
              Fashion isn't just
              what you wear.
              <br />
              It's how you feel.
            </h2>
          </div>

          <div style={styles.brandStatementText}>

            <p>
              Every collection is thoughtfully
              selected to bring confidence,
              comfort and character into your
              everyday life.
            </p>

            <button
              onClick={() =>
                navigate("/products")
              }
              style={styles.shopButton}
            >
              Explore Collection →
            </button>
          </div>

        </section>

        {/* =================================================
            LOGOUT
        ================================================= */}

        <section style={styles.accountFooter}>

          <div style={styles.footerInfo}>

            <span style={styles.footerIcon}>
              🔒
            </span>

            <div>
              <strong>
                Your account is secure
              </strong>

              <small>
                We protect your personal
                information.
              </small>
            </div>

          </div>

          <button
            onClick={handleLogout}
            style={styles.logoutButton}
          >
            Sign Out
          </button>

        </section>

      </div>
    </Layout>
  );
};

// =====================================================
// STAT CARD
// =====================================================

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  description: string;
}

const StatCard: React.FC<
  StatCardProps
> = ({
  icon,
  label,
  value,
  description,
}) => (
  <div style={styles.statCard}>
    <div style={styles.statIcon}>
      {icon}
    </div>

    <div>
      <span style={styles.statLabel}>
        {label}
      </span>

      <strong style={styles.statValue}>
        {value}
      </strong>

      <small style={styles.statDescription}>
        {description}
      </small>
    </div>
  </div>
);

// =====================================================
// INFO ITEM
// =====================================================

const InfoItem = ({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) => (
  <div style={styles.infoItem}>
    <span style={styles.infoIcon}>
      {icon}
    </span>

    <div>
      <small style={styles.infoLabel}>
        {label}
      </small>

      <strong style={styles.infoValue}>
        {value}
      </strong>
    </div>
  </div>
);

// =====================================================
// MEMBERSHIP BENEFIT
// =====================================================

const MembershipBenefit = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div style={styles.membershipBenefit}>
    <span>✓</span>

    <div>
      <strong>{title}</strong>

      <small>
        {description}
      </small>
    </div>
  </div>
);

// =====================================================
// SETTING ROW
// =====================================================

const SettingRow = ({
  icon,
  title,
  description,
  right,
}: {
  icon: string;
  title: string;
  description: string;
  right: React.ReactNode;
}) => (
  <div style={styles.settingRow}>

    <div style={styles.settingLeft}>

      <div style={styles.settingIcon}>
        {icon}
      </div>

      <div>
        <strong>
          {title}
        </strong>

        <span>
          {description}
        </span>
      </div>

    </div>

    {right}

  </div>
);

// =====================================================
// PREFERENCE SELECT
// =====================================================

const PreferenceSelect = ({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (
    value: string
  ) => void;
  options: string[];
}) => (
  <div style={styles.preferenceRow}>

    <div>
      <strong>
        {label}
      </strong>

      <span>
        Choose your preferred {label.toLowerCase()}
      </span>
    </div>

    <select
      value={value}
      onChange={(e) =>
        onChange(e.target.value)
      }
      style={styles.select}
    >
      {options.map((option) => (
        <option
          key={option}
          value={option}
        >
          {option}
        </option>
      ))}
    </select>

  </div>
);

// =====================================================
// QUICK CARD
// =====================================================

const QuickCard = ({
  icon,
  title,
  description,
  onClick,
}: {
  icon: string;
  title: string;
  description: string;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    style={styles.quickCard}
  >

    <div style={styles.quickIcon}>
      {icon}
    </div>

    <div>
      <strong>
        {title}
      </strong>

      <span>
        {description}
      </span>
    </div>

    <b>
      →
    </b>

  </button>
);

// =====================================================
// STYLES
// =====================================================

const styles: {
  [key: string]: React.CSSProperties;
} = {

  page: {
    maxWidth: "1180px",
    margin: "0 auto",
    padding: "35px 22px 70px",
    color: "#17211d",
  },

  // ===================================================
  // HERO
  // ===================================================

  hero: {
    minHeight: "260px",
    borderRadius: "20px",
    padding: "45px 48px",
    background:
      "linear-gradient(120deg,#15231d,#20372d,#315447)",
    color: "#fff",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "30px",
    overflow: "hidden",
    boxShadow:
      "0 20px 60px rgba(20,40,31,.18)",
  },

  heroContent: {},

  eyebrow: {
    margin: 0,
    fontSize: "9px",
    letterSpacing: "3px",
    fontWeight: 900,
    color: "#79cfa8",
  },

  heroTitle: {
    margin: "13px 0 12px",
    fontSize: "51px",
    lineHeight: 1,
    letterSpacing: "-2.5px",
    fontWeight: 850,
  },

  heroDescription: {
    margin: 0,
    color: "#bdccc4",
    fontSize: "13px",
    lineHeight: 1.6,
    maxWidth: "390px",
  },

  heroBadge: {
    minWidth: "230px",
    padding: "18px",
    border:
      "1px solid rgba(255,255,255,.14)",
    background:
      "rgba(255,255,255,.06)",
    backdropFilter:
      "blur(12px)",
    borderRadius: "12px",
    display: "flex",
    gap: "13px",
    alignItems: "center",
  },

  heroBadgeIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    background: "#c5a46d",
    color: "#17211d",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
    fontSize: "18px",
  },

  heroBadgeLabel: {
    display: "block",
    fontSize: "7px",
    letterSpacing: "1.8px",
    color: "#8ea99c",
    fontWeight: 900,
  },

  heroBadgeTitle: {
    display: "block",
    marginTop: "4px",
    fontSize: "13px",
  },

  heroBadgeText: {
    display: "block",
    marginTop: "3px",
    fontSize: "8px",
    color: "#aebdb6",
  },

  // ===================================================
  // PROFILE
  // ===================================================

  profileCard: {
    marginTop: "22px",
    background: "#fff",
    border: "1px solid #e3e9e5",
    borderRadius: "16px",
    padding: "28px 30px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "25px",
    boxShadow:
      "0 12px 40px rgba(24,34,30,.045)",
  },

  profileLeft: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
  },

  avatarWrapper: {
    position: "relative",
  },

  avatar: {
    width: "92px",
    height: "92px",
    borderRadius: "50%",
    background:
      "linear-gradient(135deg,#172a22,#467260)",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "30px",
    fontWeight: 900,
    border: "4px solid #edf5f0",
    boxShadow:
      "0 8px 25px rgba(20,50,38,.15)",
  },

  avatarImage: {
    width: "92px",
    height: "92px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "4px solid #edf5f0",
  },

  onlineDot: {
    position: "absolute",
    width: "14px",
    height: "14px",
    borderRadius: "50%",
    background: "#2db875",
    border: "3px solid #fff",
    right: "3px",
    bottom: "7px",
  },

  profileInfo: {
    minWidth: 0,
  },

  profileLabel: {
    margin: 0,
    color: "#159765",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: 900,
  },

  profileName: {
    margin: "6px 0 4px",
    fontSize: "25px",
    letterSpacing: "-.8px",
  },

  profileEmail: {
    margin: 0,
    color: "#727d77",
    fontSize: "11px",
  },

  profilePhone: {
    margin: "3px 0 0",
    color: "#9aa39e",
    fontSize: "10px",
  },

  memberMeta: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap",
    marginTop: "10px",
    color: "#78847e",
    fontSize: "8px",
  },

  profileActions: {
    display: "flex",
    gap: "9px",
    flexWrap: "wrap",
  },

  outlineButton: {
    border: "1px solid #dbe4df",
    background: "#fff",
    color: "#27342e",
    borderRadius: "7px",
    padding: "10px 13px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  // ===================================================
  // STATS
  // ===================================================

  statsGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(4,1fr)",
    gap: "13px",
    marginTop: "22px",
  },

  statCard: {
    background: "#fff",
    border: "1px solid #e3e9e5",
    borderRadius: "13px",
    padding: "20px",
    display: "flex",
    gap: "13px",
    alignItems: "center",
    boxShadow:
      "0 8px 30px rgba(24,34,30,.035)",
  },

  spendCard: {
    background:
      "linear-gradient(145deg,#f9fbfa,#f1f7f3)",
  },

  statIcon: {
    width: "39px",
    height: "39px",
    borderRadius: "10px",
    background: "#edf7f1",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
    fontWeight: 900,
  },

  statLabel: {
    display: "block",
    fontSize: "7px",
    letterSpacing: "1.5px",
    color: "#8b9590",
    fontWeight: 900,
  },

  statValue: {
    display: "block",
    marginTop: "4px",
    fontSize: "23px",
    lineHeight: 1,
  },

  statDescription: {
    display: "block",
    marginTop: "4px",
    fontSize: "8px",
    color: "#9ba39f",
  },

  // ===================================================
  // CONTENT
  // ===================================================

  contentGrid: {
    display: "grid",
    gridTemplateColumns:
      "1.25fr .75fr",
    gap: "18px",
    marginTop: "22px",
  },

  sectionCard: {
    background: "#fff",
    border: "1px solid #e3e9e5",
    borderRadius: "15px",
    padding: "27px",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "23px",
  },

  sectionEyebrow: {
    margin: "0 0 6px",
    color: "#159765",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: 900,
  },

  sectionTitle: {
    margin: 0,
    fontSize: "23px",
    letterSpacing: "-.7px",
  },

  sectionNumber: {
    color: "#b5beb9",
    fontSize: "10px",
    fontWeight: 900,
  },

  infoGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(2,1fr)",
    gap: "12px",
  },

  infoItem: {
    padding: "16px",
    background: "#f8faf9",
    borderRadius: "9px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  infoIcon: {
    width: "30px",
    height: "30px",
    borderRadius: "8px",
    background: "#fff",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
    fontSize: "11px",
  },

  infoLabel: {
    display: "block",
    color: "#919b96",
    fontSize: "7px",
    letterSpacing: "1px",
    fontWeight: 900,
  },

  infoValue: {
    display: "block",
    marginTop: "5px",
    fontSize: "11px",
    wordBreak: "break-word",
  },

  editButton: {
    marginTop: "20px",
    border: "none",
    background: "#17251f",
    color: "#fff",
    padding: "11px 17px",
    borderRadius: "7px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
    display: "flex",
    gap: "15px",
    alignItems: "center",
  },

  // ===================================================
  // MEMBERSHIP
  // ===================================================

  membershipCard: {
    background:
      "linear-gradient(145deg,#17251f,#2b4438)",
    color: "#fff",
    borderRadius: "15px",
    padding: "27px",
    boxShadow:
      "0 15px 40px rgba(22,39,31,.15)",
  },

  membershipTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  membershipEyebrow: {
    margin: 0,
    color: "#79cfa8",
    fontSize: "8px",
    letterSpacing: "2px",
    fontWeight: 900,
  },

  membershipSymbol: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    border: "1px solid #6c8b7c",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#d0b37d",
  },

  membershipTitle: {
    margin: "18px 0 9px",
    fontSize: "27px",
    letterSpacing: "1px",
  },

  membershipDescription: {
    margin: 0,
    color: "#b7c7be",
    fontSize: "10px",
    lineHeight: 1.7,
  },

  membershipDivider: {
    height: "1px",
    background:
      "rgba(255,255,255,.12)",
    margin: "20px 0",
  },

  membershipBenefit: {
    display: "flex",
    gap: "10px",
    marginTop: "13px",
  },

  // ===================================================
  // SETTINGS
  // ===================================================

  settingsCard: {
    marginTop: "22px",
    background: "#fff",
    border: "1px solid #e3e9e5",
    borderRadius: "16px",
    padding: "28px",
    boxShadow:
      "0 10px 35px rgba(24,34,30,.035)",
  },

  settingsHeader: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "20px",
  },

  settingsIcon: {
    width: "45px",
    height: "45px",
    borderRadius: "12px",
    background: "#edf7f1",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "19px",
  },

  settingsTitle: {
    margin: 0,
    fontSize: "23px",
  },

  settingsSubtitle: {
    margin: "5px 0 0",
    color: "#87918c",
    fontSize: "11px",
  },

  settingsRows: {
    borderTop: "1px solid #edf1ef",
  },

  settingRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    padding: "17px 0",
    borderBottom: "1px solid #edf1ef",
  },

  settingLeft: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  settingIcon: {
    width: "34px",
    height: "34px",
    borderRadius: "9px",
    background: "#f5f8f6",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  // ===================================================
  // TOGGLE
  // ===================================================

  toggle: {
    width: "46px",
    height: "25px",
    border: "none",
    borderRadius: "20px",
    padding: 0,
    position: "relative",
    cursor: "pointer",
    flexShrink: 0,
  },

  toggleCircle: {
    position: "absolute",
    top: "2px",
    left: 0,
    width: "21px",
    height: "21px",
    background: "#fff",
    borderRadius: "50%",
    boxShadow:
      "0 2px 7px rgba(0,0,0,.2)",
    transition:
      "transform .2s ease",
  },

  // ===================================================
  // PREFERENCES
  // ===================================================

  preferenceGrid: {
    display: "grid",
    gridTemplateColumns:
      "1fr 1fr",
    gap: "18px",
    marginTop: "18px",
  },

  preferenceCard: {
    background: "#fff",
    border: "1px solid #e3e9e5",
    borderRadius: "15px",
    padding: "25px",
  },

  preferenceHeader: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "20px",
  },

  preferenceIcon: {
    width: "40px",
    height: "40px",
    borderRadius: "10px",
    background: "#edf7f1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  preferenceTitle: {
    margin: 0,
    fontSize: "20px",
  },

  locationBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    padding: "15px",
    background: "#f8faf9",
    borderRadius: "10px",
  },

  locationLoading: {
    color: "#159765",
    fontSize: "10px",
    fontWeight: 800,
  },

  locationNote: {
    display: "flex",
    gap: "9px",
    marginTop: "12px",
    padding: "12px",
    background: "#eef8f3",
    borderRadius: "8px",
  },

  locationNoteP: {
    margin: 0,
    color: "#78847e",
    fontSize: "9px",
    lineHeight: 1.5,
  },

  smallActionButton: {
    marginTop: "15px",
    border: "1px solid #d8e1dc",
    background: "#fff",
    color: "#24302a",
    padding: "10px 13px",
    borderRadius: "7px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
  },

  preferenceRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    padding: "13px 0",
    borderBottom: "1px solid #edf1ef",
  },

  select: {
    minWidth: "115px",
    padding: "9px 10px",
    borderRadius: "7px",
    border: "1px solid #dce4df",
    background: "#fff",
    fontSize: "10px",
    fontWeight: 700,
    outline: "none",
  },

  // ===================================================
  // SAVE
  // ===================================================

  saveCard: {
    marginTop: "18px",
    padding: "23px 25px",
    borderRadius: "14px",
    background:
      "linear-gradient(120deg,#17251f,#284237)",
    color: "#fff",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },

  saveEyebrow: {
    margin: "0 0 5px",
    color: "#79cfa8",
    fontSize: "8px",
    letterSpacing: "1.8px",
    fontWeight: 900,
  },

  saveTitle: {
    margin: 0,
    fontSize: "18px",
  },

  saveText: {
    margin: "5px 0 0",
    color: "#aebeb5",
    fontSize: "9px",
  },

  saveButton: {
    border: "none",
    background: "#159765",
    color: "#fff",
    padding: "12px 17px",
    borderRadius: "7px",
    fontSize: "10px",
    fontWeight: 900,
    cursor: "pointer",
  },

  // ===================================================
  // QUICK
  // ===================================================

  quickSection: {
    marginTop: "30px",
  },

  quickGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(4,1fr)",
    gap: "12px",
  },

  quickCard: {
    border: "1px solid #e3e9e5",
    background: "#fff",
    borderRadius: "11px",
    padding: "17px",
    display: "flex",
    alignItems: "center",
    gap: "11px",
    textAlign: "left",
    cursor: "pointer",
    color: "#17211d",
  },

  quickIcon: {
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    background: "#eff7f2",
    color: "#159765",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
  },

  // ===================================================
  // SECURITY
  // ===================================================

  securityCard: {
    marginTop: "22px",
    padding: "23px",
    background: "#fff",
    border: "1px solid #e3e9e5",
    borderRadius: "14px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },

  securityLeft: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
  },

  securityIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "11px",
    background: "#eef8f3",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  securityTitle: {
    margin: 0,
    fontSize: "17px",
  },

  securityText: {
    margin: "4px 0 0",
    color: "#8b9590",
    fontSize: "9px",
  },

  securityActions: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },

  securityButton: {
    border: "1px solid #d8e1dc",
    background: "#fff",
    color: "#27342e",
    padding: "10px 13px",
    borderRadius: "7px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
  },

  clearButton: {
    border: "1px solid #efcccc",
    background: "#fff7f7",
    color: "#b83d3d",
    padding: "10px 13px",
    borderRadius: "7px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
  },

  // ===================================================
  // BRAND
  // ===================================================

  brandBanner: {
    marginTop: "25px",
    borderRadius: "17px",
    padding: "32px",
    background:
      "linear-gradient(125deg,#f0f6f2,#fafbf9)",
    border: "1px solid #e1e9e4",
    display: "grid",
    gridTemplateColumns:
      "65px 1fr 1fr",
    alignItems: "center",
    gap: "20px",
  },

  brandMark: {
    width: "55px",
    height: "55px",
    borderRadius: "50%",
    background: "#17251f",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
    fontWeight: 900,
  },

  brandStatement: {
    borderLeft:
      "1px solid #dce5df",
    paddingLeft: "22px",
  },

  brandStatementText: {
    paddingLeft: "20px",
  },

  shopButton: {
    border: "none",
    background: "#159765",
    color: "#fff",
    padding: "10px 14px",
    borderRadius: "7px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
  },

  // ===================================================
  // FOOTER
  // ===================================================

  accountFooter: {
    marginTop: "18px",
    padding: "17px 5px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
  },

  footerInfo: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
  },

  footerIcon: {
    fontSize: "17px",
  },

  logoutButton: {
    border: "1px solid #efcfcf",
    background: "#fff8f8",
    color: "#c44747",
    padding: "9px 16px",
    borderRadius: "7px",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
  },

  // ===================================================
  // LOADING
  // ===================================================

  loadingPage: {
    minHeight: "650px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },

  loadingLogo: {
    width: "65px",
    height: "65px",
    borderRadius: "50%",
    background: "#17251f",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: 900,
  },

  loadingLine: {
    width: "60px",
    height: "2px",
    background: "#159765",
    margin: "20px 0",
  },
};

// =====================================================
// RESPONSIVE CSS
// =====================================================

if (
  typeof document !== "undefined" &&
  !document.getElementById(
    "vastra-premium-profile-css"
  )
) {
  const style =
    document.createElement("style");

  style.id =
    "vastra-premium-profile-css";

  style.innerHTML = `
    @media (max-width: 900px) {

      .vastra-profile-page {
        padding: 25px 16px 60px !important;
      }

      .vastra-profile-stats {
        grid-template-columns: repeat(2,1fr) !important;
      }

      .vastra-profile-content {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-quick {
        grid-template-columns: repeat(2,1fr) !important;
      }
    }

    @media (max-width: 700px) {

      .vastra-profile-hero {
        flex-direction: column !important;
        align-items: flex-start !important;
      }

      .vastra-profile-card {
        flex-direction: column !important;
        align-items: flex-start !important;
      }

      .vastra-profile-preferences {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-brand {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-brand-statement {
        border-left: none !important;
        border-top: 1px solid #dce5df !important;
        padding-left: 0 !important;
        padding-top: 18px !important;
      }

      .vastra-profile-brand-text {
        padding-left: 0 !important;
      }
    }

    @media (max-width: 520px) {

      .vastra-profile-page {
        padding: 18px 12px 50px !important;
      }

      .vastra-profile-hero {
        padding: 30px 24px !important;
      }

      .vastra-profile-title {
        font-size: 38px !important;
      }

      .vastra-profile-stats {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-info-grid {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-quick {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-preferences {
        grid-template-columns: 1fr !important;
      }

      .vastra-profile-save {
        align-items: flex-start !important;
        flex-direction: column !important;
      }

      .vastra-profile-save button {
        width: 100% !important;
      }
    }

    button {
      transition:
        transform .2s ease,
        box-shadow .2s ease,
        background .2s ease;
    }

    button:hover {
      transform: translateY(-1px);
    }
  `;

  document.head.appendChild(style);
}

export default Profile;