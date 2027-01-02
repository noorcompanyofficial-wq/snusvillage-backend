const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const path = require("path");
const ejsLayouts = require("express-ejs-layouts");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const flash = require("connect-flash");
const fs = require("fs");
const StoreSettings = require("./models/StoreSettings");
const DiscountCode = require("./models/DiscountCode");
const pageViewTracker = require("./middleware/pageViewTracker");
const { isSecureDeployment } = require("./utils/deployEnv");
const { BRAND_ORDER, LOWER_STRENGTHS, STRONGER_STRENGTHS, normBrand, sortBrands } = require("./utils/brandOrder");
const { tierOf, tierById, TIERS } = require("./utils/strength");
const { suaveMark } = require("./utils/mgGroups");
const { brandPath } = require("./utils/catalogSeo");
const { ensureSuaveProducts } = require("./utils/suaveProducts");
const { ensurePabloProducts } = require("./utils/pabloProducts");
const { ensureIlumaProducts } = require("./utils/ilumaProducts");
const { ensureKiProducts } = require("./utils/kiProducts");
const { ensureIgniteProducts } = require("./utils/igniteProducts");
const { ensureValy50 } = require("./utils/valy50");
const { llmsText, llmsFullText, siteGraph } = require("./utils/siteFacts");
const { PRODUCTS: IGNITE_PRODUCTS, slugFor: igniteSlug } = require("./utils/igniteProducts");
const { ensureTemplatedDescriptions } = require("./utils/templatedDescriptions");
const { correctProductStrengths } = require("./utils/correctProductStrengths");
const { ensureMgPerPouch } = require("./utils/mgPerPouch");
const { startAbandonedCheckoutWorker } = require("./utils/abandonedCheckout");

require("dotenv").config();

const app = express();
const applePayAssociationFile = path.join(
  __dirname,
  "public",
  ".well-known",
  "apple-developer-merchantid-domain-association"
);

const defaultStoreSettings = {
  storeName: "Snus Village",
  storeEmail: "info@snusvillage.co.uk",
  storePhone: "+44 7777 222771",
  instagramUrl: "https://www.instagram.com/snusvillage.uk/",
  deliveryPrice: 0,
  freeDeliveryThreshold: 0,
  checkoutNotice: "You Will Be Redirected To SumUp To Complete Your Card Payment Securely.",
  ageGateMessage: "You Must Be 18+ To Enter This Website.",
  clickCollectBranch: "Edgware Road",
  clickCollectAddress: "SNUS VILLAGE, EDGWARE ROAD, TYBURNIA, London, W2 2HX",
  clickCollectCity: "London",
  clickCollectPostcode: "W2 2HX",
  maintenanceMode: false,
  hideVapesCategory: true,
  maintenanceMessage: "Snus Village is currently updating the website. Please check back soon.",
  promoPopupEnabled: true,
  promoPopupDelaySeconds: 20,
  promoPopupHeading: "Welcome to Snus Village!",
  promoPopupBody: "Enjoy 10% off your first order, on us.",
  promoPopupCode: "WELCOME10",
  promoPopupButtonText: "Shop Now",
  promoPopupButtonLink: "/shop",
  abandonedCheckoutReminderEnabled: false,
  abandonedCheckoutReminderEnabledAt: null,
  postalDeliveryEnabled: false,
  yotiAgeCheckEnabled: false,
  postalDispatchCutoff: "",
  bahrainDeliveryEnabled: false,
  bahrainShippingFee: null,
  bahrainCourierName: "",
  collectionHoldDays: "",
};

let cachedStoreSettings = defaultStoreSettings;
let cachedStoreSettingsAt = 0;
const STORE_SETTINGS_CACHE_MS = 60 * 1000;

async function getCachedStoreSettings() {
  const cacheAge = Date.now() - cachedStoreSettingsAt;
  const cacheBustAt = Number(global.__snusStoreSettingsCacheBust || 0);

  if (cacheAge < STORE_SETTINGS_CACHE_MS && cacheBustAt <= cachedStoreSettingsAt) {
    return cachedStoreSettings;
  }

  if (mongoose.connection.readyState !== 1) {
    cachedStoreSettings = defaultStoreSettings;
    cachedStoreSettingsAt = Date.now();
    return cachedStoreSettings;
  }

  try {
    const settings = await StoreSettings.findOneAndUpdate(
      { key: "store" },
      { $setOnInsert: { key: "store", ...defaultStoreSettings } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    ).lean();

    cachedStoreSettings = settings || defaultStoreSettings;
    cachedStoreSettingsAt = Date.now();
    return cachedStoreSettings;
  } catch (err) {
    console.log("Store settings load failed:", err.message);
    return cachedStoreSettings || defaultStoreSettings;
  }
}

let cachedWelcomeDiscount = null;
let cachedWelcomeDiscountAt = 0;
const WELCOME_DISCOUNT_CACHE_MS = 60 * 1000;

// The homepage popup must never advertise a code that doesn't actually
// work, so it's driven directly by whichever real DiscountCode an admin
// has flagged as the welcome discount (managed on the Discounts page),
// not by free-text settings fields.
async function getCachedWelcomeDiscount() {
  const cacheAge = Date.now() - cachedWelcomeDiscountAt;
  const cacheBustAt = Number(global.__snusWelcomeDiscountCacheBust || 0);

  if (cacheAge < WELCOME_DISCOUNT_CACHE_MS && cacheBustAt <= cachedWelcomeDiscountAt) {
    return cachedWelcomeDiscount;
  }

  if (mongoose.connection.readyState !== 1) {
    return cachedWelcomeDiscount;
  }

  try {
    const discount = await DiscountCode.findOne({ isWelcomeDiscount: true, isActive: true }).lean();
    const isExpired = discount?.expiresAt && new Date(discount.expiresAt) < new Date();
    const usageFinished = discount?.usageLimit > 0 && discount.usedCount >= discount.usageLimit;

    cachedWelcomeDiscount = discount && !isExpired && !usageFinished ? discount : null;
    cachedWelcomeDiscountAt = Date.now();
    return cachedWelcomeDiscount;
  } catch (err) {
    console.log("Welcome discount load failed:", err.message);
    return cachedWelcomeDiscount;
  }
}

function isMaintenanceBypass(req) {
  const allowedPrefixes = [
    "/admin",
    "/auth",
    "/css",
    "/js",
    "/images",
    "/uploads",
    "/api",
  ];

  return (
    req.path === "/maintenance" ||
    req.path === "/health" ||
    req.path === "/health/db" ||
    req.path === "/favicon.ico" ||
    req.path === "/sw.js" ||
    req.path === "/manifest.webmanifest" ||
    req.path === "/offline" ||
    req.path === "/offline.html" ||
    req.path.startsWith("/icons/") ||
    allowedPrefixes.some((prefix) => req.path.startsWith(prefix))
  );
}



// ====== Security Headers ======
// CSP stays off so GTM, Cloudinary, SumUp, Didit and the font CDNs keep
// working. The manifest and service worker are same-origin, so the other
// Helmet headers do not block them. A future CSP must allow
// manifest-src 'self' and worker-src 'self'.
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

// ====== Cart Middlware ====
const cartSession = require("./middleware/cartSession");

// ====== Routes ======
const indexRoutes = require("./routes/index");
const aboutRoutes = require("./routes/about");

const contactRouter = require("./routes/contact");

const checkoutRoutes = require("./routes/checkout");

const shopRoutes = require("./routes/shop");
const bundleRoutes = require("./routes/bundle");
const collectionsRoutes = require("./routes/collections");
const productsRoutes = require("./routes/products");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const cartRoutes = require("./routes/cart");
const Product = require("./models/Products");
const legalRoutes = require("./routes/legal");
const newsletterRoutes = require("./routes/newsletter");

const wholesaleRoutes = require("./routes/wholesale");
const wishlistRoutes = require("./routes/wishlist");
const strengthGuideRoutes = require("./routes/strength-guide");
const articlesRoutes = require("./routes/articles");
const { sitemapEntries, hasPublishedArticles } = require("./utils/articles");

// ====== Database connection ======

// ====== Trust Proxy (for real IP behind Render / Cloudflare) ======
// Live does not set NODE_ENV=production. isSecureDeployment treats Render
// (RENDER=true) and an https public URL as secure, and stays off for local http.
if (isSecureDeployment()) {
  app.set("trust proxy", 1);
}

// snusvillage.co.uk is the same shop. Send every host on that domain to the
// canonical www host, keeping the path and query. This only runs once the
// request reaches this app.
app.use((req, res, next) => {
  const raw = req.headers["x-forwarded-host"] || req.headers.host || "";
  const host = String(raw).split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  if (host === "snusvillage.co.uk" || host.endsWith(".snusvillage.co.uk")) {
    return res.redirect(301, `https://www.snusvillage.com${req.originalUrl}`);
  }
  next();
});

// ====== Compression ======
app.use(compression());

// ====== Basic Middleware ======
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const faviconFile = path.join(__dirname, "public", "images", "logo", "snus-village-logo.webp");

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

app.get("/llms.txt", async (req, res) => {
  const { deliveryFlags } = require("./utils/deliveryFlags");
  const flags = deliveryFlags(await getCachedStoreSettings());
  res.type("text/plain; charset=utf-8").send(llmsText(flags));
});

app.get("/llms-full.txt", async (req, res) => {
  const { deliveryFlags } = require("./utils/deliveryFlags");
  const flags = deliveryFlags(await getCachedStoreSettings());
  res.type("text/plain; charset=utf-8").send(llmsFullText(flags));
});

app.get("/sitemap.xml", async (req, res) => {
  try {
    const baseUrl = (process.env.APP_URL || "https://www.snusvillage.com").replace(/\/$/, "");

    const staticUrls = [
      { loc: "/", priority: "1.0" },
      { loc: "/shop", priority: "0.9" },
      { loc: "/about", priority: "0.6" },
      { loc: "/faq", priority: "0.6" },
      { loc: "/nikotin-pouches-london", priority: "0.6" },
      { loc: "/llms.txt", priority: "0.3" },
      { loc: "/llms-full.txt", priority: "0.3" },
      { loc: "/contact", priority: "0.6" },
      { loc: "/wholesale", priority: "0.7" },
      { loc: "/strength-guide", priority: "0.5" },
      ...sitemapEntries().map((entry) => ({
        loc: entry.loc,
        priority: entry.priority,
        lastmod: entry.lastmod,
        changefreq: entry.changefreq,
      })),
      { loc: "/terms-and-conditions", priority: "0.4" },
      { loc: "/privacy-policy", priority: "0.4" },
      { loc: "/delivery", priority: "0.5" },
      { loc: "/shipping-policy", priority: "0.4" },
      { loc: "/cookies-policy", priority: "0.4" },
    ];

    let products = [];
    if (mongoose.connection.readyState === 1) {
      products = await Product.find({ isActive: true, ...require("./utils/hiddenProducts").notHiddenFilter() })
        .select("_id slug brand updatedAt createdAt")
        .sort({ updatedAt: -1 })
        .lean();
    }

    const { brandSlug } = require("./utils/catalogSeo");
    const brandLastmod = new Map();
    products.forEach((product) => {
      const slug = brandSlug(product.brand);
      if (!slug) return;
      const stamp = new Date(product.updatedAt || product.createdAt || 0).getTime();
      brandLastmod.set(slug, Math.max(brandLastmod.get(slug) || 0, stamp));
    });

    const productDate = (product) => {
      const date = product.updatedAt || product.createdAt;
      return date ? new Date(date).toISOString() : "";
    };

    const urls = [
      ...staticUrls.map((page) => ({
        loc: `${baseUrl}${page.loc}`,
        lastmod: page.lastmod || "",
        changefreq:
          page.changefreq || (page.loc === "/" || page.loc === "/shop" ? "daily" : "monthly"),
        priority: page.priority,
      })),
      ...Array.from(brandLastmod.entries()).map(([slug, stamp]) => ({
        loc: `${baseUrl}/brand/${slug}`,
        lastmod: stamp ? new Date(stamp).toISOString() : "",
        changefreq: "weekly",
        priority: "0.7",
      })),
      ...products
        .filter((product) => product.slug)
        .map((product) => ({
          loc: `${baseUrl}/products/${product.slug}`,
          lastmod: productDate(product),
          changefreq: "weekly",
          priority: "0.8",
        })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    ${url.lastmod ? `<lastmod>${escapeXml(url.lastmod)}</lastmod>` : ""}
    <changefreq>${escapeXml(url.changefreq)}</changefreq>
    <priority>${escapeXml(url.priority)}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

    res.type("application/xml");
    return res.send(xml);
  } catch (error) {
    console.log("Sitemap error:", error.message);
    res.type("application/xml");
    const baseUrl = (process.env.APP_URL || "https://www.snusvillage.com").replace(/\/$/, "");
    return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeXml(baseUrl)}/</loc></url><url><loc>${escapeXml(baseUrl)}/shop</loc></url></urlset>`);
  }
});

app.get(
  "/.well-known/apple-developer-merchantid-domain-association",
  (req, res, next) => {
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.sendFile(
      applePayAssociationFile,
      { dotfiles: "allow" },
      (error) => {
        if (error) return next(error);
      }
    );
  }
);

app.get("/favicon.ico", (req, res, next) => {
  if (!fs.existsSync(faviconFile)) return next();
  res.setHeader("Cache-Control", "public, max-age=604800");
  res.type("image/webp");
  res.sendFile(faviconFile);
});

const manifestFile = path.join(__dirname, "public", "manifest.webmanifest");
const serviceWorkerFile = path.join(__dirname, "public", "sw.js");
const offlineFile = path.join(__dirname, "public", "offline.html");

app.get("/manifest.webmanifest", (req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(manifestFile);
});

// The service worker must not sit in the 30-day static cache.
app.get("/sw.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Service-Worker-Allowed", "/");
  res.sendFile(serviceWorkerFile);
});

function sendOfflinePage(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(offlineFile);
}

app.get("/offline.html", sendOfflinePage);
app.get("/offline", sendOfflinePage);

app.use(
  express.static(path.join(__dirname, "public"), {
    maxAge: "30d",
    etag: true,
    lastModified: true,
  })
);

app.use(cookieParser());
app.use(require("./middleware/locale").localeMiddleware);
app.get("/lang/:lang", require("./middleware/locale").languageSwitch);

// ====== Session ======
if (!process.env.MONGO_URI) {
  console.warn(
    "MONGO_URI is missing. Falling back to the in-memory session store (not suitable for production)."
  );
}

const sessionStore = process.env.MONGO_URI
  ? MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      ttl: 14 * 24 * 60 * 60, // 14 days
      autoRemove: "native",
    })
  : undefined;

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  const message =
    "SESSION_SECRET is not set. Using the built-in fallback secret. Set a long random SESSION_SECRET on Render before relying on live sessions.";
  if (isSecureDeployment()) {
    console.error("============================================================");
    console.error("CONFIG ERROR: " + message);
    console.error("The process will keep running so this deploy does not take the site offline.");
    console.error("============================================================");
  } else {
    console.warn(message);
  }
}

app.use(
  session({
    secret: sessionSecret || "dev_fallback_secret_change_later",
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      httpOnly: true,
      secure: isSecureDeployment(),
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

// ====== Cart Session
app.use(cartSession);

// ====== Flash ======
app.use(flash());

// ====== CSRF token issuance ======
const { ensureCsrfToken, verifyCsrfToken } = require("./middleware/csrf");
app.use(ensureCsrfToken);

// ====== Website View Analytics ======
app.use(pageViewTracker);

// ====== Auto Login via JWT  ======
app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1 && !req.session?.user && req.cookies?.jwt) {
      const User = require("./models/User");

      const user = await User.findOne({
        refreshToken: req.cookies.jwt,
      });

      if (user) {
        req.session.user = user;
        // Session restore via the JWT cookie happens after the cart
        // middleware, so claim the guest basket on this same request.
        await cartSession.claimGuestCart(req);
      }
    }
  } catch (err) {
    console.log("Auto login error:", err.message);
  }

  next();
});


function optimiseImageUrl(url, options = {}) {
  const imageUrl = String(url || "").trim();

  if (!imageUrl) return "";

  const width = Number(options.width || 600);
  const quality = options.quality || "auto:good";
  const crop = options.crop || "c_limit";

  const localWebpMap = {
    "/images/delivery/delivery.jpg": "/images/delivery/delivery.webp",
    "/images/header/h-2.jpeg": "/images/header/h-2.webp",
  };

  if (localWebpMap[imageUrl]) {
    return localWebpMap[imageUrl];
  }

  if (imageUrl.includes("res.cloudinary.com") && imageUrl.includes("/image/upload/")) {
    if (
      imageUrl.includes("/f_auto,") ||
      imageUrl.includes("/q_auto,") ||
      imageUrl.includes("/w_")
    ) {
      return imageUrl;
    }

    return imageUrl.replace(
      "/image/upload/",
      `/image/upload/f_auto,q_${quality},w_${width},${crop}/`
    );
  }

  return imageUrl;
}

function relTime(date) {
  if (!date) return "";
  const d = new Date(date);
  const diffMs = Date.now() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays} days ago`;

  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// ====== Global Variables ======
app.use(async (req, res, next) => {
  const siteUrl = (process.env.APP_URL || "https://www.snusvillage.com").replace(/\/$/, "");
  const cleanPath = (res.locals.canonicalPath || req.path) === "/" ? "" : (res.locals.canonicalPath || req.path);
  const storeSettings = await getCachedStoreSettings();
  const welcomeDiscount = await getCachedWelcomeDiscount();

  res.locals.user = req.session?.user || null;
  res.locals.currentPath = req.path;
  res.locals.canonical = `${siteUrl}${cleanPath}`;
  res.locals.error = req.flash("error");
  res.locals.success = req.flash("success");
  res.locals.query = req.query || {};
  res.locals.optimiseImageUrl = optimiseImageUrl;
  res.locals.relTime = relTime;
  res.locals.storeSettings = storeSettings;
  res.locals.deliveryFlags = require("./utils/deliveryFlags").deliveryFlags(storeSettings);
  req.app.locals.postalEnabled = res.locals.deliveryFlags.postalEnabled;
  req.app.locals.bahrainEnabled = res.locals.deliveryFlags.bahrainEnabled;
  res.locals.hasPublishedArticles = hasPublishedArticles();
  res.locals.welcomeDiscount = welcomeDiscount;
  res.locals.brandOrder = BRAND_ORDER;
  res.locals.siteGraph = siteGraph();
  res.locals.igniteProductLinks = IGNITE_PRODUCTS.map((item) => ({
    href: `/products/${igniteSlug(item)}`,
    label: `Ignite ${item.code} ${item.form === "pod" ? "Pods" : "Kit"} ${item.flavour}`,
  }));
  res.locals.brandGroups = { lower: LOWER_STRENGTHS, stronger: STRONGER_STRENGTHS };
  res.locals.normBrand = normBrand;
  res.locals.sortBrands = sortBrands;
  res.locals.tierOf = tierOf;
  res.locals.tierById = tierById;
  res.locals.suaveMarkOf = suaveMark;
  res.locals.brandPath = brandPath;
  res.locals.strengthTiers = TIERS;
  next();
});

// ====== EJS setup ======
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.set("layout", "layouts/layout");

app.use(ejsLayouts);

// ====== CSRF token verification (after res.locals + ejsLayouts so a 403 render gets the full site layout) ======
app.use(verifyCsrfToken);

app.get("/maintenance", async (req, res) => {
  const settings = await getCachedStoreSettings();

  res.status(settings.maintenanceMode ? 503 : 200).render("maintenance/maintenance", {
    layout: false,
    title: "Snus Village Maintenance",
    settings,
  });
});

app.use((req, res, next) => {
  const settings = res.locals.storeSettings || cachedStoreSettings;

  if (settings?.maintenanceMode && !isMaintenanceBypass(req)) {
    return res.status(503).render("maintenance/maintenance", {
      layout: false,
      title: "Snus Village Maintenance",
      settings,
    });
  }

  next();
});

// ====== Health Check ======
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Snus Village backend is running",
    timestamp: new Date().toISOString(),
  });
});
app.get("/health/db", (req, res) => {
  const mongoState = mongoose.connection.readyState;

  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  res.status(mongoState === 1 ? 200 : 503).json({
    status: mongoState === 1 ? "ok" : "error",
    database: states[mongoState] || "unknown",
    timestamp: new Date().toISOString(),
  });
});
app.get("/health/shipping", async (req, res) => {
  const provider = String(process.env.SHIPPING_PROVIDER || "royal_mail").toLowerCase();
  const parcel2goConfigured = Boolean(
    process.env.PARCEL2GO_CLIENT_ID &&
      process.env.PARCEL2GO_CLIENT_SECRET &&
      process.env.PARCEL2GO_SERVICE_SLUG &&
      process.env.PARCEL2GO_SENDER_POSTCODE
  );

  let connection = null;
  if (provider === "parcel2go" && parcel2goConfigured) {
    const { verifyConnection } = require("./utils/parcel2go");
    connection = await verifyConnection();
  }
  const healthy = provider !== "parcel2go" || Boolean(connection?.ok);

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "error",
    provider,
    parcel2goConfigured,
    parcel2goEnvironment:
      String(process.env.PARCEL2GO_SANDBOX || "true").toLowerCase() === "false"
        ? "live"
        : "sandbox",
    authenticationVerified: connection?.authentication ?? null,
    quoteVerified: connection?.quote ?? null,
  });
});

// ====== Routes ======
app.use("/", indexRoutes);
app.use("/about", aboutRoutes);
app.use("/nikotin-pouches-london", require("./routes/nikotin"));

app.use("/contact", contactRouter);

app.use("/shop", shopRoutes);
app.use("/brand", require("./routes/brand"));
app.use("/bundle", bundleRoutes);
app.use("/collections", collectionsRoutes);
app.use("/products", productsRoutes);
app.use("/auth", authRoutes);
app.use("/checkout", checkoutRoutes);
app.use("/admin", adminRoutes);
app.use("/newsletter", newsletterRoutes);
app.use("/", legalRoutes);

app.use("/cart", cartRoutes);

app.use("/wholesale", wholesaleRoutes);
app.use("/wishlist", wishlistRoutes);
app.use("/strength-guide", strengthGuideRoutes);
app.use("/articles", articlesRoutes);

app.use((req, res) => {
  res.status(404).render("404", {
    title: "Page Not Found",
    robots: "noindex, nofollow",
  });
});

app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(500).render("500", {
    title: "Server Error",
  });
});

// ====== Start Server ======
const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    if (fs.existsSync(applePayAssociationFile)) {
      console.log(`Apple Pay association file found: ${applePayAssociationFile}`);
    } else {
      console.warn(`WARNING: Apple Pay association file is missing: ${applePayAssociationFile}`);
    }

    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
    server.on("error", (error) => {
      console.error(`Server failed to listen on port ${PORT}: ${error.message}`);
      process.exit(1);
    });

    if (!process.env.MONGO_URI) {
      console.warn("MONGO_URI is missing. Database-backed features will not save.");
    } else {
      mongoose
        .connect(process.env.MONGO_URI)
        .then(async () => {
          console.log("MongoDB connected");
          try {
            const suave = await ensureSuaveProducts(mongoose.connection);
            console.log(`Suave catalog ready: ${suave.after} products (${suave.created} created, ${suave.updated} refreshed)`);
          } catch (seedErr) {
            console.error("Suave catalog seed failed:", seedErr.message);
          }
          try {
            const pablo = await ensurePabloProducts(mongoose.connection);
            console.log(`Pablo catalog ready: ${pablo.after} products (${pablo.created} created, ${pablo.skipped} already present)`);
          } catch (seedErr) {
            console.error("Pablo catalog seed failed:", seedErr.message);
          }
          try {
            const valy = await ensureValy50(mongoose.connection);
            console.log(`VALY50 promo ${valy.created ? "created" : "ready"}`);
          } catch (seedErr) {
            console.error("VALY50 promo seed failed:", seedErr.message);
          }
          try {
            const ignite = await ensureIgniteProducts(mongoose.connection);
            console.log(`Ignite catalog ready: ${ignite.after} products (${ignite.created} created, ${ignite.updated} refreshed)`);
          } catch (seedErr) {
            console.error("Ignite catalog seed failed:", seedErr.message);
          }
          try {
            const iluma = await ensureIlumaProducts(mongoose.connection);
            console.log(`Iluma catalog ready: ${iluma.after} products (${iluma.created} created, ${iluma.skipped} already present)`);
          } catch (seedErr) {
            console.error("Iluma catalog seed failed:", seedErr.message);
          }
          try {
            const ki = await ensureKiProducts(mongoose.connection);
            console.log(`KI Village catalog ready: ${ki.after} products (${ki.created} created, ${ki.skipped} already present)`);
          } catch (seedErr) {
            console.error("KI Village catalog seed failed:", seedErr.message);
          }
          try {
            const copy = await ensureTemplatedDescriptions(mongoose.connection);
            console.log(
              `Templated descriptions: ${copy.updated} rewritten, ${copy.skipped} already set, ${copy.missing} not in the catalogue (${copy.targets} targets)`
            );
          } catch (seedErr) {
            console.error("Templated description update failed:", seedErr.message);
          }
          try {
            const mg = await ensureMgPerPouch(mongoose.connection);
            if (mg.updated) console.log(`Copied confirmed mg-per-pouch values onto ${mg.updated} products`);
          } catch (seedErr) {
            console.error("mg-per-pouch backfill failed:", seedErr.message);
          }
          try {
            const strengths = await correctProductStrengths();
            if (strengths.length) {
              console.log(`Product strength corrections: ${strengths.map((item) => item.slug).join(", ")}`);
            }
          } catch (seedErr) {
            console.error("Product strength correction failed:", seedErr.message);
          }
          startAbandonedCheckoutWorker();
        })
        .catch((err) => {
          console.error("MongoDB connection failed:", err.message);
        });
    }
  } catch (err) {
    console.error("Server start failed:", err.message);
  }
}

startServer();
