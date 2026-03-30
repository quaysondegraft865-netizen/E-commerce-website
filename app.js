const CART_STORAGE_KEY = "novashop_cart";
const COUPON_STORAGE_KEY = "novashop_coupon";
const WISHLIST_STORAGE_KEY = "novashop_wishlist";
const THEME_STORAGE_KEY = "novashop_theme";
const AUTH_STORAGE_KEY = "novashop_auth";

const state = {
  products: [],
  cart: [],
  activeCoupon: "",
  discountRate: 0,
  wishlist: [],
  theme: "light",
  reviews: [],
  backendError: "",
  authMode: "login",
  auth: { token: "", user: null }
};

const productGrid = document.getElementById("product-grid");
const cartCount = document.getElementById("cart-count");
const cartPanel = document.getElementById("cart-panel");
const cartItems = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");
const categoryFilter = document.getElementById("category-filter");
const searchInput = document.getElementById("search-input");
const sortFilter = document.getElementById("sort-filter");
const minPriceInput = document.getElementById("min-price");
const maxPriceInput = document.getElementById("max-price");
const checkoutModal = document.getElementById("checkout-modal");
const orderMessage = document.getElementById("order-message");
const checkoutForm = document.getElementById("checkout-form");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartDiscount = document.getElementById("cart-discount");
const couponCodeInput = document.getElementById("coupon-code");
const couponMessage = document.getElementById("coupon-message");
const quickViewModal = document.getElementById("quick-view-modal");
const quickViewContent = document.getElementById("quick-view-content");
const wishlistCount = document.getElementById("wishlist-count");
const wishlistGrid = document.getElementById("wishlist-grid");
const wishlistOnlyInput = document.getElementById("wishlist-only");
const themeToggle = document.getElementById("theme-toggle");
const reviewsSummary = document.getElementById("reviews-summary");
const reviewsList = document.getElementById("reviews-list");
const customersGrid = document.getElementById("customers-grid");
const reviewForm = document.getElementById("review-form");
const authStatus = document.getElementById("auth-status");
const openAuthModalBtn = document.getElementById("open-auth-modal");
const logoutBtn = document.getElementById("logout-btn");
const authModal = document.getElementById("auth-modal");
const authTitle = document.getElementById("auth-title");
const authForm = document.getElementById("auth-form");
const authName = document.getElementById("auth-name");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authMessage = document.getElementById("auth-message");
const switchAuthModeBtn = document.getElementById("switch-auth-mode");
const checkoutSummary = document.getElementById("checkout-summary");
const checkoutCustomer = document.getElementById("checkout-customer");

function money(value) {
  return `$${Number(value).toFixed(2)}`;
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.auth.token) headers.Authorization = `Bearer ${state.auth.token}`;

  const response = await fetch(path, { ...options, headers });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || data.message || "Request failed");
  }
  return response.json();
}

function isLoggedIn() {
  return Boolean(state.auth.token && state.auth.user);
}

function renderAuthUi() {
  if (isLoggedIn()) {
    authStatus.textContent = state.auth.user.name;
    openAuthModalBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
  } else {
    authStatus.textContent = "Guest";
    openAuthModalBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
  }
}

function setAuthMode(mode) {
  state.authMode = mode;
  const isRegister = mode === "register";
  authTitle.textContent = isRegister ? "Create Account" : "Sign In";
  authName.parentElement.style.display = isRegister ? "grid" : "none";
  authName.required = isRegister;
  switchAuthModeBtn.textContent = isRegister ? "Already have an account? Sign in" : "Create account instead";
  authMessage.textContent = "";
}

function saveAuth() {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state.auth));
  renderAuthUi();
}

function clearAuth() {
  state.auth = { token: "", user: null };
  saveAuth();
  renderCart();
}

function sortProducts(items, mode) {
  const sorted = [...items];
  if (mode === "price-asc") sorted.sort((a, b) => a.price - b.price);
  if (mode === "price-desc") sorted.sort((a, b) => b.price - a.price);
  if (mode === "rating-desc") sorted.sort((a, b) => b.rating - a.rating);
  return sorted;
}

function currentSubtotal() {
  return state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

let searchTimeout;

function renderProducts(filteredProducts = null) {
  if (state.backendError) {
    productGrid.innerHTML = `<p class="empty-products">${state.backendError}</p>`;
    return;
  }

  let visible = filteredProducts || state.products;
  const selected = categoryFilter.value;
  const term = searchInput.value.trim().toLowerCase();
  const minPrice = Number(minPriceInput.value);
  const maxPrice = Number(maxPriceInput.value);

  if (!filteredProducts) {
    visible = visible.filter((product) => {
      const categoryMatch = selected === "all" || product.category === selected;
      const searchMatch = product.name.toLowerCase().includes(term);
      const minMatch = Number.isFinite(minPrice) && minPrice > 0 ? product.price >= minPrice : true;
      const maxMatch = Number.isFinite(maxPrice) && maxPrice > 0 ? product.price <= maxPrice : true;
      const wishlistMatch = wishlistOnlyInput.checked ? state.wishlist.includes(product.id) : true;
      return categoryMatch && searchMatch && minMatch && maxMatch && wishlistMatch;
    });
  }

  const sortedVisible = sortProducts(visible, sortFilter.value);
  if (!sortedVisible.length) {
    productGrid.innerHTML = `<p class="empty-products">No products found. Try another filter.</p>`;
    return;
  }

  productGrid.innerHTML = sortedVisible
    .map(
      (product) => `
      <article class="product-card">
        <div class="product-image">
          ${product.image ? `<img src="${product.image}" alt="${product.name}" />` : product.icon}
        </div>
        <div class="product-body">
          <h3 class="product-name">${product.name}</h3>
          <p class="product-meta">${product.category} • ⭐ ${product.rating} • ${product.stock} in stock</p>
          <div class="product-row">
            <strong>${money(product.price)}</strong>
            <div class="product-actions">
              <button class="wish-btn ${state.wishlist.includes(product.id) ? "active" : ""}" data-id="${product.id}">
                ${state.wishlist.includes(product.id) ? "♥" : "♡"}
              </button>
              <button class="view-btn" data-id="${product.id}">View</button>
              <button class="add-btn" data-id="${product.id}">Add</button>
            </div>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

async function fetchFilteredProducts() {
  const term = searchInput.value.trim();
  if (term.length < 3) {
    renderProducts();
    return;
  }
  try {
    const params = new URLSearchParams({
      q: term,
      category: categoryFilter.value,
      minPrice: minPriceInput.value || 0,
      maxPrice: maxPriceInput.value || '',
      sort: sortFilter.value
    });
    const filtered = await api(`/api/products/search?${params}`);
    state.products = filtered; // Update state for cart/wishlist
    renderProducts(filtered);
  } catch (error) {
    console.error('Search failed:', error);
    renderProducts();
  }
}

function renderWishlist() {
  wishlistCount.textContent = state.wishlist.length;
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(state.wishlist));

  const items = state.products.filter((product) => state.wishlist.includes(product.id));
  if (!items.length) {
    wishlistGrid.innerHTML = "<p>No items in wishlist yet.</p>";
    return;
  }

  wishlistGrid.innerHTML = items
    .map(
      (item) => `
      <article class="wishlist-item">
        <img src="${item.image || "/assets/customers/guest.svg"}" alt="${item.name}" class="wishlist-thumb" />
        <div>
          <strong>${item.name}</strong><br />
          <small>${money(item.price)}</small>
        </div>
      </article>
    `
    )
    .join("");
}

function renderReviews() {
  const total = state.reviews.reduce((sum, review) => sum + Number(review.rating), 0);
  const avg = state.reviews.length ? (total / state.reviews.length).toFixed(1) : "0.0";
  reviewsSummary.textContent = `${state.reviews.length} review(s) • Average rating: ${avg}/5`;
  reviewsList.innerHTML = state.reviews
    .map(
      (review) => `
      <article class="review-card">
        <div class="review-head">
          <img src="${review.avatar || "/assets/customers/guest.svg"}" alt="${review.reviewer}" class="customer-avatar" />
          <div><strong>${review.reviewer}</strong> <span>• ⭐ ${review.rating}</span></div>
        </div>
        <p>${review.comment}</p>
      </article>
    `
    )
    .join("");
}

function renderCustomers() {
  const picks = state.reviews.slice(0, 3);
  if (!picks.length) {
    customersGrid.innerHTML = "<p>No customer stories yet.</p>";
    return;
  }
  customersGrid.innerHTML = picks
    .map(
      (review) => `
      <article class="customer-card">
        <img src="${review.avatar || "/assets/customers/guest.svg"}" alt="${review.reviewer}" class="customer-avatar large" />
        <strong>${review.reviewer}</strong>
        <p>"${review.comment}"</p>
      </article>
    `
    )
    .join("");
}

function applyTheme() {
  document.body.classList.toggle("dark-mode", state.theme === "dark");
  themeToggle.textContent = state.theme === "dark" ? "Light" : "Dark";
  localStorage.setItem(THEME_STORAGE_KEY, state.theme);
}

function renderCart() {
  const itemCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = currentSubtotal();
  const discountAmount = subtotal * state.discountRate;
  const total = subtotal - discountAmount;

  cartCount.textContent = itemCount;
  cartSubtotal.textContent = money(subtotal);
  cartDiscount.textContent = `-${money(discountAmount)}`;
  cartTotal.textContent = money(total);
  checkoutSummary.innerHTML = `
    <p><strong>Items:</strong> ${itemCount}</p>
    <p><strong>Subtotal:</strong> ${money(subtotal)}</p>
    <p><strong>Discount:</strong> -${money(discountAmount)}</p>
    <p><strong>Payable:</strong> ${money(total)}</p>
  `;
  checkoutCustomer.innerHTML = isLoggedIn()
    ? `
      <div class="review-head">
        <img src="/assets/customers/guest.svg" alt="${state.auth.user.name}" class="customer-avatar" />
        <div>
          <strong>${state.auth.user.name}</strong><br />
          <small>${state.auth.user.email}</small>
        </div>
      </div>
    `
    : `<p class="coupon-message">Sign in to place this order.</p>`;

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
  localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify({ code: state.activeCoupon, rate: state.discountRate }));
  couponCodeInput.value = state.activeCoupon;

  if (!state.cart.length) {
    cartItems.innerHTML = "<p>Your cart is empty.</p>";
    return;
  }

  cartItems.innerHTML = state.cart
    .map(
      (item) => `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong><br />
          <small>${money(item.price)} each</small>
        </div>
        <div class="qty-controls">
          <button data-action="decrease" data-id="${item.id}">-</button>
          <span>${item.qty}</span>
          <button data-action="increase" data-id="${item.id}">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

function loadLocalState() {
  try {
    state.cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
  } catch (_error) {
    state.cart = [];
  }
  try {
    state.wishlist = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || "[]").map(Number);
  } catch (_error) {
    state.wishlist = [];
  }
  try {
    const couponState = JSON.parse(localStorage.getItem(COUPON_STORAGE_KEY) || "{}");
    state.activeCoupon = String(couponState.code || "");
    state.discountRate = Number(couponState.rate || 0);
  } catch (_error) {
    state.activeCoupon = "";
    state.discountRate = 0;
  }
  const theme = localStorage.getItem(THEME_STORAGE_KEY);
  if (theme === "dark" || theme === "light") state.theme = theme;
  try {
    const auth = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || "{}");
    if (auth && typeof auth.token === "string" && auth.user) state.auth = auth;
  } catch (_error) {
    clearAuth();
  }
}

function reconcileCartWithProducts() {
  state.cart = state.cart
    .map((storedItem) => {
      const product = state.products.find((p) => p.id === Number(storedItem.id));
      const qty = Number(storedItem.qty);
      if (!product || !Number.isFinite(qty) || qty < 1) return null;
      return { ...product, qty: Math.min(qty, product.stock) };
    })
    .filter(Boolean);
}

function addToCart(productId) {
  const product = state.products.find((p) => p.id === Number(productId));
  if (!product || product.stock < 1) return;
  const existing = state.cart.find((item) => item.id === product.id);
  if (existing) {
    if (existing.qty >= product.stock) return;
    existing.qty += 1;
  } else {
    state.cart.push({ ...product, qty: 1 });
  }
  renderCart();
}

function updateQuantity(productId, action) {
  const item = state.cart.find((p) => p.id === Number(productId));
  if (!item) return;
  if (action === "increase" && item.qty < item.stock) item.qty += 1;
  if (action === "decrease") item.qty -= 1;
  state.cart = state.cart.filter((p) => p.qty > 0);
  renderCart();
}

function toggleWishlist(productId) {
  const id = Number(productId);
  if (state.wishlist.includes(id)) {
    state.wishlist = state.wishlist.filter((itemId) => itemId !== id);
  } else {
    state.wishlist.push(id);
  }
  renderProducts();
  renderWishlist();
}

function openQuickView(productId) {
  const product = state.products.find((p) => p.id === Number(productId));
  if (!product) return;
  quickViewContent.innerHTML = `
    <div class="quick-view">
      ${
        product.image
          ? `<img src="${product.image}" alt="${product.name}" class="quick-product-image" />`
          : `<p class="quick-icon">${product.icon}</p>`
      }
      <h4>${product.name}</h4>
      <p>${product.description}</p>
      <p><strong>Price:</strong> ${money(product.price)}</p>
      <p><strong>Rating:</strong> ${product.rating} / 5</p>
      <p><strong>Stock:</strong> ${product.stock}</p>
      <button class="add-btn" data-id="${product.id}">Add to Cart</button>
    </div>
  `;
  quickViewModal.classList.remove("hidden");
  quickViewModal.setAttribute("aria-hidden", "false");
}

async function applyCoupon() {
  const code = couponCodeInput.value.trim().toUpperCase();
  if (!code) {
    state.activeCoupon = "";
    state.discountRate = 0;
    couponMessage.textContent = "Coupon cleared.";
    renderCart();
    return;
  }
  try {
    const result = await api("/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code, subtotal: currentSubtotal() })
    });
    state.activeCoupon = result.code;
    state.discountRate = Number(result.discountRate || 0);
    couponMessage.textContent = `${result.code} applied successfully.`;
  } catch (error) {
    state.activeCoupon = "";
    state.discountRate = 0;
    couponMessage.textContent = error.message;
  }
  renderCart();
}

async function submitReview(event) {
  event.preventDefault();
  const formData = new FormData(reviewForm);
  const reviewer = String(formData.get("reviewer") || "").trim();
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") || "").trim();
  if (!reviewer || !comment || rating < 1 || rating > 5) return;
  try {
    const review = await api("/api/reviews", {
      method: "POST",
      body: JSON.stringify({ reviewer, rating, comment, avatar: "/assets/customers/guest.svg" })
    });
    if (!review.avatar) review.avatar = "/assets/customers/guest.svg";
    state.reviews.unshift(review);
    renderReviews();
    renderCustomers();
    reviewForm.reset();
  } catch (error) {
    alert(`Could not submit review: ${error.message}`);
  }
}

async function submitOrder(event) {
  event.preventDefault();
  if (!state.cart.length) return;
  if (!isLoggedIn()) {
    orderMessage.textContent = "Please sign in before checkout.";
    authModal.classList.remove("hidden");
    setAuthMode("login");
    return;
  }

  const formData = new FormData(checkoutForm);
  const customer = {
    name: String(formData.get("name") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    address: String(formData.get("address") || "").trim()
  };

  try {
    const subtotal = currentSubtotal();
    const order = await api("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customer,
        items: state.cart.map((item) => ({ id: item.id, name: item.name, price: item.price, qty: item.qty })),
        couponCode: state.activeCoupon
      })
    });

    // Initialize Paystack payment
    const payResponse = await api("/api/paystack/initialize", {
      method: "POST",
      body: JSON.stringify({
        amount: order.total,
        email: customer.email,
        orderId: order.id
      })
    });

    if (payResponse.status) {
      const handler = PaystackPop.setup({
        key: payResponse.key,
        email: customer.email,
        amount: order.total * 100, // kobo
        ref: order.id,
        onClose: () => {
          alert("Payment cancelled. Order pending.");
        },
        callback: async (payResponse) => {
          // Verify payment
          const verifyResponse = await api("/api/paystack/verify", {
            method: "POST",
            body: JSON.stringify({ reference: payResponse.reference })
          });
          if (verifyResponse.status) {
            state.cart = [];
            state.activeCoupon = "";
            state.discountRate = 0;
            renderCart();
            checkoutForm.reset();
            orderMessage.textContent = `Payment successful! Order ${order.id} confirmed.`;
            checkoutModal.classList.add("hidden");
            checkoutModal.setAttribute("aria-hidden", "true");
          } else {
            orderMessage.textContent = "Payment verification failed. Contact support.";
          }
        }
      });
      handler.openIframe();
    }
  } catch (error) {
    orderMessage.textContent = `Checkout failed: ${error.message}`;
  }
}

async function submitAuth(event) {
  event.preventDefault();
  const payload = {
    email: authEmail.value.trim(),
    password: authPassword.value
  };
  if (state.authMode === "register") payload.name = authName.value.trim();

  const endpoint = state.authMode === "register" ? "/api/auth/register" : "/api/auth/login";
  try {
    const result = await api(endpoint, { method: "POST", body: JSON.stringify(payload) });
    state.auth = { token: result.token, user: result.user };
    saveAuth();
    renderCart();
    authMessage.textContent = "Authentication successful.";
    authForm.reset();
    authModal.classList.add("hidden");
  } catch (error) {
    authMessage.textContent = error.message;
  }
}

function registerListeners() {
  document.addEventListener("click", (event) => {
    const addButton = event.target.closest(".add-btn");
    if (addButton) addToCart(addButton.dataset.id);
    const qtyButton = event.target.closest(".qty-controls button");
    if (qtyButton) updateQuantity(qtyButton.dataset.id, qtyButton.dataset.action);
    const viewButton = event.target.closest(".view-btn");
    if (viewButton) openQuickView(viewButton.dataset.id);
    const wishButton = event.target.closest(".wish-btn");
    if (wishButton) toggleWishlist(wishButton.dataset.id);
  });

  categoryFilter.addEventListener("change", renderProducts);
  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(fetchFilteredProducts, 300);
  });
  sortFilter.addEventListener("change", renderProducts);
  minPriceInput.addEventListener("input", renderProducts);
  maxPriceInput.addEventListener("input", renderProducts);
  wishlistOnlyInput.addEventListener("change", renderProducts);
  document.getElementById("clear-filters").addEventListener("click", () => {
    categoryFilter.value = "all";
    searchInput.value = "";
    sortFilter.value = "popular";
    minPriceInput.value = "";
    maxPriceInput.value = "";
    wishlistOnlyInput.checked = false;
    renderProducts();
  });

  document.getElementById("apply-coupon").addEventListener("click", applyCoupon);
  document.getElementById("close-quick-view").addEventListener("click", () => {
    quickViewModal.classList.add("hidden");
    quickViewModal.setAttribute("aria-hidden", "true");
  });
  document.getElementById("wishlist-toggle").addEventListener("click", () => {
    document.getElementById("wishlist").scrollIntoView({ behavior: "smooth" });
  });
  themeToggle.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme();
  });

  document.getElementById("cart-toggle").addEventListener("click", () => {
    cartPanel.classList.add("open");
    cartPanel.setAttribute("aria-hidden", "false");
  });
  document.getElementById("close-cart").addEventListener("click", () => {
    cartPanel.classList.remove("open");
    cartPanel.setAttribute("aria-hidden", "true");
  });
  document.getElementById("checkout-btn").addEventListener("click", () => {
    if (!state.cart.length) {
      orderMessage.textContent = "Please add products before checkout.";
      return;
    }
    checkoutModal.classList.remove("hidden");
    checkoutModal.setAttribute("aria-hidden", "false");
    orderMessage.textContent = "";
  });
  document.getElementById("close-modal").addEventListener("click", () => {
    checkoutModal.classList.add("hidden");
    checkoutModal.setAttribute("aria-hidden", "true");
  });

  openAuthModalBtn.addEventListener("click", () => {
    setAuthMode("login");
    authModal.classList.remove("hidden");
    authModal.setAttribute("aria-hidden", "false");
  });
  document.getElementById("close-auth-modal").addEventListener("click", () => {
    authModal.classList.add("hidden");
    authModal.setAttribute("aria-hidden", "true");
  });
  switchAuthModeBtn.addEventListener("click", () => {
    setAuthMode(state.authMode === "login" ? "register" : "login");
  });
  logoutBtn.addEventListener("click", () => clearAuth());
  authForm.addEventListener("submit", submitAuth);

  checkoutForm.addEventListener("submit", submitOrder);
  reviewForm.addEventListener("submit", submitReview);
}

async function init() {
  loadLocalState();
  applyTheme();
  renderAuthUi();
  setAuthMode("login");
  registerListeners();

  try {
    const [products, reviews] = await Promise.all([api("/api/products"), api("/api/reviews")]);
    state.products = products;
    state.reviews = reviews.map((review) => ({
      ...review,
      avatar: review.avatar || "/assets/customers/guest.svg"
    }));
    reconcileCartWithProducts();
  } catch (error) {
    state.backendError = `Backend not running: ${error.message}`;
  }

  renderProducts();
  renderCart();
  renderWishlist();
  renderReviews();
  renderCustomers();
}

init();
