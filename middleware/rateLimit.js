const rateLimit = require("express-rate-limit");

//  AUTH (login/register/verify/reset)
const AUTH_REDIRECT_BY_PATH = {
  "/auth/register": "/auth/register",
  "/auth/login": "/auth/login",
  "/auth/verify": "/auth/verify",
  "/auth/resend-code": "/auth/verify",
  "/auth/forgot": "/auth/forgot",
  "/auth/reset-verify": "/auth/reset-verify",
  "/auth/resend-reset": "/auth/reset-verify",
  "/auth/reset-password": "/auth/reset",
};

exports.authLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 min
  max: 5,
  handler: (req, res) => {
    req.flash("error", "Too many attempts. Please wait a minute and try again.");
    return res.redirect(AUTH_REDIRECT_BY_PATH[req.path] || "/auth/login");
  },
});

// Contact form and the website chat panel. A person correcting a typo
// stays well under this. A scanner posting hundreds of probes does not.
exports.contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  handler: (req, res) => {
    if (req.path === "/direct" || req.is("application/json")) {
      return res.status(429).json({
        ok: false,
        message: "Too many messages. Please wait a few minutes and try again.",
      });
    }

    return res.redirect("/contact?error=limited");
  },
});

exports.wholesaleLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  handler: (req, res) => {
    req.flash(
      "error",
      "Too many applications from this connection. Please wait a few minutes and try again."
    );
    return res.redirect("/wholesale");
  },
});

exports.postcodeCheckLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return res.status(429).json({
      ok: false,
      reason: "rate_limited",
      message: "Too many postcode checks. Please wait a minute and try again.",
    });
  },
});

exports.newsletterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  handler: (req, res) => {
    const referrer = req.get("referer");
    const host = req.get("host");

    try {
      const url = new URL(referrer || "/", `${req.protocol}://${host}`);
      if (url.host === host) {
        url.searchParams.set("newsletter", "limited");
        url.hash = "newsletter";
        return res.redirect(`${url.pathname}${url.search}${url.hash}`);
      }
    } catch (error) {
      // Fall through to a safe local redirect.
    }

    return res.redirect("/?newsletter=limited#newsletter");
  },
});
