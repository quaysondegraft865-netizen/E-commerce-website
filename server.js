const express = require("express");
const cors = require("cors");
const fs = require("fs/promises");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "novashop_dev_secret_change_me";
const DATA_DIR = path.join(__dirname, "data");
const PRODUCTS_PATH = path.join(DATA_DIR, "products.json");
const REVIEWS_PATH = path.join(DATA_DIR, "reviews.json");
const ORDERS_PATH = path.join(DATA_DIR, "orders.json");
const USERS_PATH = path.join(DATA_DIR, "users.json");
const coupons = {
  WELCOME20: 0.2,
  SAVE10: 0.1
};

const Paystack = require('paystack')(process.env.PAYSTACK_SECRET_KEY || 'sk_test_your_secret_key_here');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

async function readJson(filePath, fallback = []) {
  try {
    const content = await fs.readFile(filePath, "utf8");
    return JSON.parse(content);
  } catch (_error) {
    return fallback;
  }
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function getTokenFromHeader(req) {
  const authHeader = String(req.headers.authorization || "");
  if (!authHeader.startsWith("Bearer ")) return "";
  return authHeader.slice(7).trim();
}

function requireAuth(req, res, next) {
  try {
    const token = getTokenFromHeader(req);
    if (!token) {
      res.status(401).json({ error: "Missing auth token." });
      return;
    }
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (_error) {
    res.status(401).json({ error: "Invalid or expired auth token." });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ error: "Admin access required." });
    return;
  }
  next();
}

async function ensureSeedAdmin() {
  const users = await readJson(USERS_PATH, []);
  const hasAdmin = users.some((user) => user.role === "admin");
  if (hasAdmin) return;

  const passwordHash = await bcrypt.hash("admin123", 10);
  users.unshift({
    id: Date.now(),
    name: "Admin User",
    email: "admin@novashop.com",
    passwordHash,
    role: "admin",
    createdAt: new Date().toISOString()
  });
  await writeJson(USERS_PATH, users);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "NovaShop API is running" });
});

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name || !email || password.length < 6) {
    res.status(400).json({ error: "Name, email and password (min 6 chars) are required." });
    return;
  }

  const users = await readJson(USERS_PATH, []);
  if (users.some((user) => user.email === email)) {
    res.status(409).json({ error: "Email already exists." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: Date.now(),
    name,
    email,
    passwordHash,
    role: "customer",
    createdAt: new Date().toISOString()
  };
  users.unshift(user);
  await writeJson(USERS_PATH, users);

  const token = createToken(user);
  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const users = await readJson(USERS_PATH, []);
  const user = users.find((item) => item.email === email);

  if (!user) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const token = createToken(user);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.get("/api/products", async (_req, res) => {
  const products = await readJson(PRODUCTS_PATH, []);
  res.json(products);
});

app.get("/api/products/search", async (req, res) => {
  let products = await readJson(PRODUCTS_PATH, []);
  const q = String(req.query.q || "").trim().toLowerCase();
  const category = String(req.query.category || "all").toLowerCase();
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || Infinity);
  const sort = String(req.query.sort || "popular").toLowerCase();

  // Filter
  products = products.filter((product) => {
    const nameMatch = product.name.toLowerCase().includes(q);
    const catMatch = category === "all" || product.category === category;
    const priceMatch = product.price >= minPrice && product.price <= maxPrice;
    return nameMatch || catMatch || priceMatch;
  });

  // Sort
  if (sort === "price-asc") products.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") products.sort((a, b) => b.price - a.price);
  if (sort === "rating-desc") products.sort((a, b) => b.rating - a.rating);

  res.json(products);
});

app.get("/api/reviews", async (_req, res) => {
  const reviews = await readJson(REVIEWS_PATH, []);
  res.json(reviews);
});

app.post("/api/reviews", async (req, res) => {
  const reviewer = String(req.body.reviewer || "").trim();
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();
  const avatar = String(req.body.avatar || "/assets/customers/guest.svg");

  if (!reviewer || !comment || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: "Invalid review payload." });
    return;
  }

  const reviews = await readJson(REVIEWS_PATH, []);
  const review = {
    id: Date.now(),
    reviewer,
    avatar,
    rating,
    comment,
    createdAt: new Date().toISOString()
  };
  reviews.unshift(review);
  await writeJson(REVIEWS_PATH, reviews);
  res.status(201).json(review);
});

app.post("/api/coupons/validate", (req, res) => {
  const code = String(req.body.code || "").trim().toUpperCase();
  const subtotal = Number(req.body.subtotal || 0);
  const discountRate = coupons[code] || 0;
  const discountAmount = subtotal * discountRate;
  const total = Math.max(0, subtotal - discountAmount);

  if (!discountRate) {
    res.status(400).json({ valid: false, message: "Invalid coupon code." });
    return;
  }

  res.json({ valid: true, code, discountRate, discountAmount, total });
});

app.post("/api/paystack/initialize", requireAuth, async (req, res) => {
  const { amount, email, orderId } = req.body; // amount in kobo (NGN*100)
  if (!amount || !email || !orderId) {
    res.status(400).json({ error: "Missing amount, email, or orderId" });
    return;
  }

  try {
    const response = await Paystack.transaction.initialize({
      amount: amount * 100, // to kobo
      email,
      reference: orderId,
      callback_url: `${req.headers.origin || 'http://localhost:3000'}/#checkout-success`,
      metadata: { userId: req.user.sub }
    });
    res.json({ 
      status: true, 
      data: response.data,
      key: process.env.PAYSTACK_PUBLIC_KEY || 'pk_test_your_public_key_here'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/paystack/verify", async (req, res) => {
  const { reference } = req.body;
  if (!reference) {
    res.status(400).json({ error: "Missing reference" });
    return;
  }

  try {
    const response = await Paystack.transaction.verify(reference);
    if (response.status) {
      // Update order status (logic here)
      res.json({ status: true, data: response.data });
    } else {
      res.status(400).json({ error: "Payment verification failed" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/orders", requireAuth, async (req, res) => {
  const customer = req.body.customer || {};
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const couponCode = String(req.body.couponCode || "").trim().toUpperCase();
  const name = String(customer.name || "").trim();
  const email = String(customer.email || "").trim();
  const address = String(customer.address || "").trim();

  if (!name || !email || !address || items.length === 0) {
    res.status(400).json({ error: "Invalid order payload." });
    return;
  }

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
    0
  );
  const discountRate = coupons[couponCode] || 0;
  const discountAmount = subtotal * discountRate;
  const total = Math.max(0, subtotal - discountAmount);

  const order = {
    id: `ORD-${Date.now()}`,
    userId: req.user.sub,
    customer: { name, email, address },
    items,
    couponCode,
    subtotal,
    discountAmount,
    total,
    status: "pending",
    createdAt: new Date().toISOString()
  };

  const orders = await readJson(ORDERS_PATH, []);
  orders.unshift(order);
  await writeJson(ORDERS_PATH, orders);
  res.status(201).json(order);
});

app.get("/api/orders", requireAuth, async (req, res) => {
  const orders = await readJson(ORDERS_PATH, []);
  if (req.user.role === "admin") {
    res.json(orders);
    return;
  }

  res.json(orders.filter((order) => Number(order.userId) === Number(req.user.sub)));
});

app.post("/api/admin/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const users = await readJson(USERS_PATH, []);
  const user = users.find((item) => item.email === email && item.role === "admin");

  if (!user) {
    res.status(401).json({ ok: false, error: "Invalid admin credentials." });
    return;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ ok: false, error: "Invalid admin credentials." });
    return;
  }

  const token = createToken(user);
  res.json({
    ok: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

app.post("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
  let payload = req.body || {};
  const name = String(payload.name || "").trim();
  const category = String(payload.category || "").trim().toLowerCase();
  const price = Number(payload.price);
  const stock = Number(payload.stock);
  const icon = String(payload.icon || "🛍️");
  const rating = Number(payload.rating || 4.0);
  const description = String(payload.description || "").trim();

  if (!name || !category || !Number.isFinite(price) || !Number.isFinite(stock)) {
    res.status(400).json({ error: "Invalid product payload." });
    return;
  }

  let image = payload.image || "";
  // Handle file upload (multer middleware needed)
  if (req.file) {
    // Upload to Cloudinary (config needed)
    image = req.file.path; // placeholder
  }

  const products = await readJson(PRODUCTS_PATH, []);
  const product = {
    id: Date.now(),
    name,
    category,
    price,
    stock,
    icon,
    image,
    rating: Number.isFinite(rating) ? rating : 4.0,
    description
  };
  products.unshift(product);
  await writeJson(PRODUCTS_PATH, products);
  res.status(201).json(product);
});

app.patch("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const productId = Number(req.params.id);
  const patch = req.body || {};
  const products = await readJson(PRODUCTS_PATH, []);
  const target = products.find((item) => item.id === productId);

  if (!target) {
    res.status(404).json({ error: "Product not found." });
    return;
  }

  if (patch.name !== undefined) target.name = String(patch.name).trim() || target.name;
  if (patch.category !== undefined) target.category = String(patch.category).trim().toLowerCase() || target.category;
  if (patch.price !== undefined && Number.isFinite(Number(patch.price))) target.price = Number(patch.price);
  if (patch.stock !== undefined && Number.isFinite(Number(patch.stock))) target.stock = Number(patch.stock);
  if (patch.icon !== undefined) target.icon = String(patch.icon).trim() || target.icon;
  if (patch.image !== undefined) target.image = String(patch.image).trim();
  if (patch.rating !== undefined && Number.isFinite(Number(patch.rating))) target.rating = Number(patch.rating);
  if (patch.description !== undefined) target.description = String(patch.description).trim();

  await writeJson(PRODUCTS_PATH, products);
  res.json(target);
});

app.delete("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const productId = Number(req.params.id);
  const products = await readJson(PRODUCTS_PATH, []);
  const nextProducts = products.filter((item) => item.id !== productId);

  if (nextProducts.length === products.length) {
    res.status(404).json({ error: "Product not found." });
    return;
  }

  await writeJson(PRODUCTS_PATH, nextProducts);
  res.json({ ok: true });
});

app.patch("/api/admin/orders/:id/status", requireAuth, requireAdmin, async (req, res) => {
  const orderId = String(req.params.id);
  const status = String(req.body.status || "").trim().toLowerCase();
  const allowed = ["pending", "paid", "shipped", "delivered", "cancelled"];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: "Invalid status." });
    return;
  }

  const orders = await readJson(ORDERS_PATH, []);
  const order = orders.find((item) => item.id === orderId);
  if (!order) {
    res.status(404).json({ error: "Order not found." });
    return;
  }

  order.status = status;
  await writeJson(ORDERS_PATH, orders);
  res.json(order);
});

async function start() {
  await ensureSeedAdmin();
  app.listen(PORT, () => {
    console.log(`NovaShop server running on http://localhost:${PORT}`);
  });
}

start();
