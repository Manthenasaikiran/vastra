import axios, {
  AxiosInstance,
  AxiosRequestConfig,
} from "axios";

// =====================================================
// API CONFIGURATION
// =====================================================

const API_BASE_URL =
  process.env.REACT_APP_API_URL ||
  "http://localhost:3000";

// =====================================================
// AXIOS INSTANCE
// =====================================================

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// =====================================================
// TOKEN
// IMPORTANT: ONLY ONE getToken FUNCTION
// =====================================================

export const getToken = (): string | null => {
  return localStorage.getItem("token");
};

// =====================================================
// REQUEST INTERCEPTOR
// =====================================================

api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers = config.headers || {};

      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// =====================================================
// RESPONSE INTERCEPTOR
// Refresh the short-lived access token once after a 401.
// The refresh token itself stays in the HttpOnly cookie and
// is never read or stored by the browser application.
// =====================================================
let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = api
      .post("/auth/refresh", undefined, {
        // Explicitly send the HttpOnly refresh cookie.
        withCredentials: true,
      })
      .then((response) => {
        const token =
          response.data?.accessToken ||
          response.data?.token ||
          response.data?.data?.accessToken ||
          null;

        if (token) localStorage.setItem("token", token);
        return token;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error?.response?.status;

    const requestUrl = String(originalRequest?.url || "");
    const isAuthRequest =
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/verify-msg91-token");

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthRequest) {
      originalRequest._retry = true;
      const token = await refreshAccessToken();

      if (token) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      }

      logout();
    }

    // Avoid noisy production console logging of response bodies/tokens.
    return Promise.reject(error);
  }
);

// =====================================================
// GENERIC API REQUEST
// =====================================================

export const apiRequest = <
  T = any
>(
  config: AxiosRequestConfig
) => {
  return api.request<T>(config);
};

// =====================================================
// AUTHENTICATION
// =====================================================

// =====================================================
// REGISTER
// =====================================================

export const register = (
  data: any
) => {
  return api.post(
    "/auth/register",
    data
  );
};

// =====================================================
// LOGIN
// =====================================================

export const login = (
  data: any
) => {
  return api.post(
    "/auth/login",
    data
  );
};

// =====================================================
// MSG91 OTP WIDGET
// The browser sends only the verified MSG91 access token.
// The MSG91 server Authkey remains backend-only.
// =====================================================
export const verifyMsg91Token = (
  mobile: string,
  accessToken: string
) => {
  return api.post("/auth/verify-msg91-token", {
    mobile,
    accessToken,
  });
};

// =====================================================
// SAVE LOGIN SESSION
// Supports:
//
// saveLoginSession(token, user)
//
// OR
//
// saveLoginSession({
//   token,
//   user
// })
// =====================================================

export const saveLoginSession = (
  tokenOrData: any,
  userArg?: any
) => {
  let token: string | null = null;
  let user: any = null;

  // ---------------------------------------------------
  // FORMAT:
  // saveLoginSession(token, user)
  // ---------------------------------------------------

  if (
    typeof tokenOrData ===
    "string"
  ) {
    token = tokenOrData;
    user = userArg;
  }

  // ---------------------------------------------------
  // FORMAT:
  // saveLoginSession({
  //   token,
  //   user
  // })
  // ---------------------------------------------------

  else if (
    tokenOrData &&
    typeof tokenOrData ===
      "object"
  ) {
    token =
      tokenOrData.token ||
      tokenOrData.accessToken ||
      tokenOrData.access_token ||
      null;

    user =
      tokenOrData.user ||
      tokenOrData.data?.user ||
      null;
  }

  // ---------------------------------------------------
  // SAVE TOKEN
  // ---------------------------------------------------

  if (token) {
    localStorage.setItem(
      "token",
      token
    );
  }

  // ---------------------------------------------------
  // SAVE USER
  // ---------------------------------------------------

  if (user) {
    localStorage.setItem(
      "user",
      JSON.stringify(user)
    );
  }

  // ---------------------------------------------------
  // LOGIN FLAG
  // ---------------------------------------------------

  localStorage.setItem(
    "isLoggedIn",
    "true"
  );

  return {
    token,
    user,
  };
};

// =====================================================
// LOGOUT
// =====================================================

export const logout = () => {
  localStorage.removeItem(
    "token"
  );

  localStorage.removeItem(
    "user"
  );

  localStorage.removeItem(
    "isLoggedIn"
  );
};

// =====================================================
// IS AUTHENTICATED
// =====================================================

export const isAuthenticated =
  (): boolean => {
    const token =
      localStorage.getItem(
        "token"
      );

    return Boolean(token);
  };

// =====================================================
// CURRENT USER / ROLE HELPERS
// =====================================================

export interface SessionUser {
  id?: number;
  name?: string;
  email?: string | null;
  mobile?: string | null;
  role?: string;
  isVerified?: boolean;
}

export const getCurrentUser = (): SessionUser | null => {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
};

export const getRole = (user: SessionUser | null = getCurrentUser()): string | null => {
  const role = user?.role;
  return typeof role === "string" ? role.toUpperCase() : null;
};

export const hasRole = (...roles: string[]): boolean => {
  const currentRole = getRole();
  return Boolean(currentRole && roles.map((r) => r.toUpperCase()).includes(currentRole));
};

// =====================================================
// GET CURRENT USER
// =====================================================

export const getUser = () => {
  return api.get(
    "/auth/me"
  );
};

// =====================================================
// VERIFY SESSION
// =====================================================

export const verifySession = () => {
  return api.get(
    "/auth/me"
  );
};

// =====================================================
// USER PROFILE
// =====================================================

// GET PROFILE

export const getProfile = () => {
  return api.get(
    "/users/profile"
  );
};

// GET USER PROFILE

export const getUserProfile = () => {
  return api.get(
    "/users/profile"
  );
};

// UPDATE PROFILE

export const updateProfile = (
  data: any
) => {
  return api.patch(
    "/users/profile",
    data
  );
};

// UPDATE USER PROFILE

export const updateUserProfile = (
  data: any
) => {
  return api.patch(
    "/users/profile",
    data
  );
};

// GET USERS

export const getUsers = () => {
  return api.get(
    "/users"
  );
};

// =====================================================
// PRODUCTS
// =====================================================

// =====================================================
// GET ALL PRODUCTS
// =====================================================

export const getProducts = (
  params?: any
) => {
  return api.get(
    "/products",
    {
      params,
    }
  );
};

// =====================================================
// GET SINGLE PRODUCT
// =====================================================

export const getProduct = (
  id: number | string
) => {
  return api.get(
    `/products/${id}`
  );
};

// =====================================================
// SEARCH PRODUCTS
// =====================================================

export const search = (
  query: string
) => {
  return api.get(
    "/products/search",
    {
      params: {
        name: query,
      },
    }
  );
};

// =====================================================
// CREATE PRODUCT
// =====================================================

export const createProduct = (
  data: any
) => {
  return api.post(
    "/products",
    data
  );
};

// =====================================================
// UPDATE PRODUCT
// =====================================================

export const updateProduct = (
  id: number | string,
  data: any
) => {
  return api.patch(
    `/products/${id}`,
    data
  );
};

// =====================================================
// DELETE PRODUCT
// =====================================================

export const deleteProduct = (
  id: number | string
) => {
  return api.delete(
    `/products/${id}`
  );
};

// =====================================================
// IMAGE UPLOAD
// =====================================================

export const uploadImage = (
  formData: FormData
) => {
  return api.post(
    "/upload/image",
    formData,
    {
      headers: {
        "Content-Type":
          "multipart/form-data",
      },
    }
  );
};

// =====================================================
// CART
// =====================================================

// =====================================================
// GET CART
// =====================================================

export const getCart = () => {
  return api.get(
    "/cart"
  );
};

// =====================================================
// ADD TO CART
// =====================================================

export const addToCart = (
  productId: number | string,
  quantity: number = 1,
  variantId?: number | string
) => {
  return api.post(
    "/cart",
    {
      productId: Number(productId),
      quantity,
      ...(variantId !== undefined ? { variantId: Number(variantId) } : {}),
    }
  );
};

// =====================================================
// UPDATE CART QUANTITY
//
// BACKEND:
// PATCH /cart/:id
//
// BODY:
// {
//   quantity: number
// }
// =====================================================

export const updateCartQuantity = (
  cartId: number | string,
  quantity: number
) => {
  return api.patch(
    `/cart/${cartId}`,
    {
      quantity,
    }
  );
};

// =====================================================
// REMOVE CART ITEM
//
// BACKEND:
// DELETE /cart/:id
// =====================================================

export const removeFromCart = (
  cartId: number | string
) => {
  return api.delete(
    `/cart/${cartId}`
  );
};

// =====================================================
// WISHLIST
// =====================================================

// =====================================================
// GET WISHLIST
// =====================================================

export const getWishlist = () => {
  return api.get(
    "/wishlist"
  );
};

// =====================================================
// ADD WISHLIST
// =====================================================

export const addToWishlist = (
  productId: number | string
) => {
  return api.post(
    "/wishlist",
    {
      productId,
    }
  );
};

// =====================================================
// REMOVE WISHLIST
// =====================================================

export const removeFromWishlist = (
  productId: number | string
) => {
  return api.delete(
    `/wishlist/${productId}`
  );
};

// =====================================================
// ALIAS
// =====================================================

export const removewishlist =
  removeFromWishlist;

export const removeWishlist =
  removeFromWishlist;

// =====================================================
// ORDERS
// =====================================================

// =====================================================
// GET ORDERS
// =====================================================

export const getOrders = () => {
  // Customers must use the ownership-scoped endpoint.
  // GET /orders is ADMIN-only.
  return api.get("/orders/mine");
};

// =====================================================
// GET SINGLE ORDER
// =====================================================

export const getOrder = (
  id: number | string
) => {
  return api.get(
    `/orders/${id}`
  );
};

// =====================================================
// CREATE ORDER
// =====================================================

export const createOrder = (
  data: any
) => {
  return api.post(
    "/orders",
    data
  );
};

// =====================================================
// UPDATE ORDER
// =====================================================

export const updateOrder = (
  id: number | string,
  data: any
) => {
  return api.patch(
    `/orders/${id}`,
    data
  );
};

// =====================================================
// CANCEL ORDER
// =====================================================

export const cancelOrder = (
  id: number | string
) => {
  return api.patch(
    `/orders/${id}/cancel`
  );
};

// =====================================================
// PAYMENT
// =====================================================

// =====================================================
// CREATE PAYMENT ORDER
// =====================================================

export const createPaymentOrder = (
  data: any
) => {
  return api.post(
    "/payment/create-order",
    data
  );
};

// =====================================================
// CREATE RAZORPAY ORDER
// =====================================================

export const createRazorpayOrder = (
  data: any
) => {
  return api.post(
    "/payment/create-order",
    data
  );
};

// =====================================================
// VERIFY PAYMENT
// =====================================================

export const verifyPayment = (
  data: any
) => {
  return api.post(
    "/payment/verify",
    data
  );
};

// =====================================================
// VERIFY PAYMENT SIGNATURE
// =====================================================

export const verifyPaymentSignature = (
  data: any
) => {
  return api.post(
    "/payment/verify",
    data
  );
};

// =====================================================
// COD ORDER
// =====================================================

export const createCodOrder = (
  data: any
) => {
  return api.post(
    "/payment/cod",
    data
  );
};

// =====================================================
// GET PAYMENTS
// =====================================================

export const getPayments = () => {
  return api.get(
    "/payment/all"
  );
};

// =====================================================
// ADMIN
// =====================================================

// =====================================================
// ADMIN PRODUCTS
// =====================================================

export const getAdminProducts = () => {
  return api.get(
    "/products"
  );
};

// =====================================================
// ADMIN USERS
// =====================================================

export const getAdminUsers = () => {
  return api.get(
    "/users"
  );
};

// =====================================================
// ADMIN DELETE PRODUCT
// =====================================================

export const deleteAdminProduct = (
  id: number | string
) => {
  return api.delete(
    `/products/${id}`
  );
};

// =====================================================
// DEFAULT EXPORT
// =====================================================

export default api;
// =====================================================
// ADMIN / OPERATIONS
// =====================================================
export const getAdminOrders = () => api.get('/orders');
export const updateAdminOrderStatus = (id: number | string, status: string) => api.patch(`/orders/${id}/status/${encodeURIComponent(status)}`);
export const getAdminPayments = () => api.get('/payment/all');
export const getDeliveryPartners = () => api.get('/delivery/partners');
export const createDeliveryPartner = (data: any) => api.post('/delivery/partners', data);
export const assignDelivery = (orderId: number | string, deliveryPartnerId: number | string) =>
  api.post(`/delivery/orders/${orderId}/assign`, { deliveryPartnerId: Number(deliveryPartnerId) });


// =====================================================
// PHASE 6: NOTIFICATIONS, TRACKING, RETURNS & REFUNDS
// =====================================================
export const getNotifications = () => api.get('/notifications');
export const getUnreadNotificationCount = () => api.get('/notifications/unread-count');
export const markNotificationRead = (id: number | string) => api.patch(`/notifications/${id}/read`);
export const getOrderTracking = (id: number | string) => api.get(`/orders/${id}/tracking`);
export const requestReturn = (orderId: number | string, reason: string, details?: string) =>
  api.post('/returns', { orderId: Number(orderId), reason, details });
export const getMyReturns = () => api.get('/returns/mine');
export const getAdminReturns = () => api.get('/returns');
export const updateReturnStatus = (id: number | string, status: string) =>
  api.patch(`/returns/${id}/status`, { status });
export const createRefund = (returnRequestId: number | string, amountPaise: number, reason?: string) =>
  api.post(`/returns/${returnRequestId}/refund`, { amountPaise, reason });

// =====================================================
// PRODUCTION CHECKOUT
// =====================================================

export const checkoutOrder = (data: {
  shippingAddress: {
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
    landmark?: string;
  };
  billingAddress?: {
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
    landmark?: string;
  };
  cartItemIds?: number[];
}) => api.post('/orders/checkout', data);

// =====================================================
// VASTRA AI — PERSONALIZATION / WARDROBE
// =====================================================
export const getAiProfile = () => api.get('/ai/profile');
export const saveAiProfile = (data: any) => api.put('/ai/profile', data);
export const getAiWardrobe = () => api.get('/ai/wardrobe');
export const addAiWardrobeItem = (data: any) => api.post('/ai/wardrobe', data);
export const deleteAiWardrobeItem = (id: number | string) => api.delete(`/ai/wardrobe/${id}`);
export const getAiLooks = () => api.get('/ai/looks');
export const saveAiLook = (data: any) => api.post('/ai/looks', data);
export const generateAiStyle = (data: { occasion: string; prompt?: string; budgetPaise?: number }) => api.post('/ai/style', data);
export const generateMultimodalStyle = (image: File | null, data: { occasion?: string; prompt?: string; budgetPaise?: number; garmentId?: string }) => { const form = new FormData(); if (image) form.append('image', image); Object.entries(data).forEach(([key, value]) => { if (value !== undefined && value !== '') form.append(key, String(value)); }); return api.post('/ai/multimodal-style', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 }); };
export const getAiDailyFeed = () => api.get('/ai/daily-feed');
export const getPersonalizedHome = () => api.get('/ai/personalized-home');
export const sendAiInteraction = (data: { productId: number; action: string; context?: string }) => api.post('/ai/interaction', data);

export const visualSearch = (image: File, query?: string) => {
  const form = new FormData();
  form.append('image', image);
  if (query) form.append('query', query);
  return api.post('/ai/visual-search', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 });
};

export const aiTryOn = (image: File, data: { garmentImageUrl?: string; garmentId?: string; prompt?: string }) => {
  const form = new FormData();
  form.append('image', image);
  Object.entries(data).forEach(([key, value]) => { if (value) form.append(key, value); });
  return api.post('/ai/try-on', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
};

// =====================================================
// SOCIAL / FASHION COMMUNITY
// =====================================================
export const getSocialFeed = (page = 1, limit = 20) => api.get('/social/feed', { params: { page, limit } });
export const createSocialPost = (data: { title: string; caption?: string; imageUrl?: string; occasion?: string; productIds?: number[] }) => api.post('/social/posts', data);
export const toggleSocialLike = (postId: number) => api.post(`/social/posts/${postId}/like`);
export const getSocialComments = (postId: number) => api.get(`/social/posts/${postId}/comments`);
export const addSocialComment = (postId: number, body: string) => api.post(`/social/posts/${postId}/comments`, { body });
export const toggleSocialFollow = (creatorId: number) => api.post(`/social/creators/${creatorId}/follow`);
export const getSocialCreator = (creatorId: number) => api.get(`/social/creators/${creatorId}`);

// =====================================================
// CREATOR ECONOMY
// =====================================================
export const getCreatorMe = () => api.get('/creator/me');
export const updateCreatorProfile = (data: any) => api.put('/creator/profile', data);
export const createCreatorCollection = (data: any) => api.post('/creator/collections', data);
export const createCreatorReferral = (data: any) => api.post('/creator/referral', data);
