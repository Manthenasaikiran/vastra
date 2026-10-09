import React, { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import RoleRedirect from "./components/RoleRedirect";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Home = lazy(() => import("./pages/Home"));
const Products = lazy(() => import("./pages/Products"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders"));
const Payment = lazy(() => import("./pages/Payment"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const OrderTracking = lazy(() => import("./pages/OrderTracking"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Returns = lazy(() => import("./pages/Returns"));
const Profile = lazy(() => import("./pages/Profile"));
const ProfileEdit = lazy(() => import("./pages/ProfileEdit"));
const VastraAI = lazy(() => import("./pages/VastraAI"));
const VastraSocial = lazy(() => import("./pages/VastraSocial"));
const CreatorDashboard = lazy(() => import("./pages/CreatorDashboard"));
const Loyalty = lazy(() => import("./pages/Loyalty"));
const PersonalizedHome = lazy(() => import("./pages/PersonalizedHome"));
const Intelligence = lazy(() => import("./pages/Intelligence"));

// Privileged application areas are lazy-loaded so customer sessions do not
// download the admin/delivery application bundles during normal browsing.
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const DeliveryDashboard = lazy(() => import("./pages/DeliveryDashboard"));

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
      <Suspense fallback={<div style={{ minHeight: "60vh", display: "grid", placeItems: "center", fontFamily: "Arial, sans-serif" }}>Loading Vastra…</div>}>
        <Routes>

        {/* =================================================
            ROOT
        ================================================= */}

        <Route path="/" element={<RoleRedirect />} />

        {/* =================================================
            PUBLIC
        ================================================= */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* =================================================
            HOME
        ================================================= */}

        <Route
          path="/home"
          element={<Home />}
        />

        {/* =================================================
            PRODUCTS
        ================================================= */}

        <Route
          path="/products"
          element={<Products />}
        />

        <Route
          path="/products/:id"
          element={<ProductDetails />}
        />

        {/* =================================================
            CART
        ================================================= */}

        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <Cart />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            WISHLIST
        ================================================= */}

        <Route
          path="/wishlist"
          element={
            <ProtectedRoute>
              <Wishlist />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            CHECKOUT
        ================================================= */}

        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            ORDERS
        ================================================= */}

        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            PAYMENT
        ================================================= */}

        <Route
          path="/payment"
          element={
            <ProtectedRoute>
              <Payment />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            ORDER SUCCESS
        ================================================= */}

        <Route
          path="/orders/:id/tracking"
          element={
            <ProtectedRoute>
              <OrderTracking />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />

        <Route
          path="/returns"
          element={
            <ProtectedRoute>
              <Returns />
            </ProtectedRoute>
          }
        />

        <Route
          path="/order-success"
          element={
            <ProtectedRoute>
              <OrderSuccess />
            </ProtectedRoute>
          }
        />

        <Route path="/ai" element={<VastraAI />} />

        <Route path="/discover" element={<ProtectedRoute><VastraSocial /></ProtectedRoute>} />
        <Route path="/creator" element={<ProtectedRoute><CreatorDashboard /></ProtectedRoute>} />
        <Route path="/membership" element={<ProtectedRoute><Loyalty /></ProtectedRoute>} />
        <Route path="/for-you" element={<ProtectedRoute><PersonalizedHome /></ProtectedRoute>} />
        <Route path="/intelligence" element={<ProtectedRoute><Intelligence /></ProtectedRoute>} />

        {/* =================================================
            PROFILE
        ================================================= */}

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile/edit"
          element={
            <ProtectedRoute>
              <ProfileEdit />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            ADMIN
        ================================================= */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/delivery"
          element={
            <ProtectedRoute allowedRoles={["DELIVERY_PARTNER"]}>
              <DeliveryDashboard />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            UNKNOWN ROUTE
        ================================================= */}

        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

        </Routes>
      </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;