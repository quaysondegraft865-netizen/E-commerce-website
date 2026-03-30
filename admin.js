let adminToken = "";

const loginForm = document.getElementById("admin-login-form");
const loginMessage = document.getElementById("admin-login-message");
const dashboard = document.getElementById("admin-dashboard");
const addProductForm = document.getElementById("add-product-form");
const productMessage = document.getElementById("product-message");
const adminProducts = document.getElementById("admin-products");
const adminOrders = document.getElementById("admin-orders");

async function api(path, options = {}, needsAuth = false) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (needsAuth && adminToken) headers.Authorization = `Bearer ${adminToken}`;

  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function money(value) {
  return `$${Number(value).toFixed(2)}`;
}

async function loadProducts() {
  const products = await api("/api/products");
  adminProducts.innerHTML = products
    .map(
      (product) => `
      <article class="review-card">
        <strong>${product.name}</strong> (${product.category})<br />
        <small>${money(product.price)} • Stock: ${product.stock}</small>
        <div style="margin-top:8px">${product.image ? `<img src="${product.image}" alt="${product.name}" class="admin-product-thumb" />` : ""}</div>
        <div class="product-actions" style="margin-top:8px">
          <button class="view-btn" data-action="stock-minus" data-id="${product.id}">- Stock</button>
          <button class="view-btn" data-action="stock-plus" data-id="${product.id}">+ Stock</button>
          <button class="wish-btn active" data-action="delete-product" data-id="${product.id}">Delete</button>
        </div>
      </article>
    `
    )
    .join("");
}

async function loadOrders() {
  const orders = await api("/api/orders", {}, true);
  if (!orders.length) {
    adminOrders.innerHTML = "<p>No orders yet.</p>";
    return;
  }

  adminOrders.innerHTML = orders
    .map(
      (order) => `
      <article class="review-card">
        <strong>${order.id}</strong> • ${order.customer.name}<br />
        <small>${money(order.total)} • ${order.status || "pending"}</small>
        <div class="product-actions" style="margin-top:8px">
          <button class="view-btn" data-action="set-status" data-status="paid" data-id="${order.id}">Paid</button>
          <button class="view-btn" data-action="set-status" data-status="shipped" data-id="${order.id}">Shipped</button>
          <button class="view-btn" data-action="set-status" data-status="delivered" data-id="${order.id}">Delivered</button>
          <button class="wish-btn active" data-action="set-status" data-status="cancelled" data-id="${order.id}">Cancel</button>
        </div>
      </article>
    `
    )
    .join("");
}

async function refreshDashboard() {
  await Promise.all([loadProducts(), loadOrders()]);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = String(document.getElementById("admin-email").value || "").trim();
  const password = String(document.getElementById("admin-password").value || "");
  if (!email || !password) return;

  try {
    const result = await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    adminToken = result.token;
    loginMessage.textContent = "Access granted.";
    dashboard.classList.remove("hidden");
    await refreshDashboard();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

addProductForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(addProductForm);
  const payload = {
    name: String(formData.get("name") || "").trim(),
    category: String(formData.get("category") || "").trim(),
    price: Number(formData.get("price")),
    stock: Number(formData.get("stock")),
    icon: String(formData.get("icon") || "").trim(),
    image: String(formData.get("image") || "").trim(),
    rating: Number(formData.get("rating")),
    description: String(formData.get("description") || "").trim()
  };

  try {
    await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) }, true);
    productMessage.textContent = "Product created.";
    addProductForm.reset();
    await loadProducts();
  } catch (error) {
    productMessage.textContent = error.message;
  }
});

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || !adminToken) return;
  const action = button.dataset.action;
  const id = button.dataset.id;

  try {
    if (action === "delete-product") {
      await api(`/api/admin/products/${id}`, { method: "DELETE" }, true);
      await loadProducts();
      return;
    }

    if (action === "stock-minus" || action === "stock-plus") {
      const products = await api("/api/products");
      const product = products.find((item) => item.id === Number(id));
      if (!product) return;
      const nextStock = action === "stock-plus" ? product.stock + 1 : Math.max(0, product.stock - 1);
      await api(`/api/admin/products/${id}`, { method: "PATCH", body: JSON.stringify({ stock: nextStock }) }, true);
      await loadProducts();
      return;
    }

    if (action === "set-status") {
      await api(
        `/api/admin/orders/${id}/status`,
        { method: "PATCH", body: JSON.stringify({ status: button.dataset.status }) },
        true
      );
      await loadOrders();
    }
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});
