const {
  t,
  isBot,
  prefersArabic,
  stripLangPrefix,
  localizePath,
  shouldSkip,
} = require("../utils/i18n");

const COOKIE = "sv_lang";

function cookieLang(req) {
  const value = String(req.cookies?.[COOKIE] || "").toLowerCase();
  return value === "ar" || value === "en" ? value : "";
}

function localeMiddleware(req, res, next) {
  const originalPath = req.path || "/";
  const chosen = cookieLang(req);
  const onArabicPath = originalPath === "/ar" || originalPath.startsWith("/ar/");

  if (!shouldSkip(originalPath) && !isBot(req) && req.method === "GET") {
    if (chosen === "en") {
      // A saved English choice is never overridden.
    } else if (chosen === "ar" && !onArabicPath) {
      const target = localizePath("ar", originalPath) + (req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "");
      return res.redirect(302, target);
    } else if (!chosen && !onArabicPath && prefersArabic(req)) {
      const target = localizePath("ar", originalPath) + (req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "");
      return res.redirect(302, target);
    }
  }

  const lang = onArabicPath || chosen === "ar" ? (onArabicPath ? "ar" : chosen || "en") : "en";
  const activeLang = onArabicPath ? "ar" : lang === "ar" && chosen === "ar" ? "ar" : "en";

  if (onArabicPath) {
    const stripped = stripLangPrefix(originalPath);
    const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    req.url = stripped + query;
  }

  req.lang = onArabicPath ? "ar" : "en";
  req.localePath = originalPath;
  res.locals.localePath = originalPath;

  const siteUrl = (process.env.APP_URL || "https://www.snusvillage.com").replace(/\/$/, "");
  const barePath = stripLangPrefix(originalPath);
  res.locals.lang = req.lang;
  res.locals.dir = req.lang === "ar" ? "rtl" : "ltr";
  res.locals.t = (key, vars) => t(req.lang, key, vars);
  res.locals.lp = (pathname) => localizePath(req.lang, pathname);
  res.locals.hreflangEn = `${siteUrl}${barePath === "/" ? "/" : barePath}`;
  res.locals.hreflangAr = `${siteUrl}${localizePath("ar", barePath)}`;
  res.locals.canonicalPath = localizePath(req.lang, barePath);

  const originalRedirect = res.redirect.bind(res);
  res.redirect = function patchedRedirect(statusOrUrl, maybeUrl) {
    const hasStatus = typeof statusOrUrl === "number";
    const status = hasStatus ? statusOrUrl : 302;
    let url = hasStatus ? maybeUrl : statusOrUrl;
    if (typeof url === "string" && url.startsWith("/") && !url.startsWith("/ar") && !url.startsWith("/admin") && !url.startsWith("/lang/")) {
      url = localizePath(req.lang, url);
    }
    return hasStatus ? originalRedirect(status, url) : originalRedirect(url);
  };

  next();
}

function languageSwitch(req, res) {
  const nextLang = req.params.lang === "ar" ? "ar" : "en";
  res.cookie(COOKIE, nextLang, {
    maxAge: 365 * 24 * 60 * 60 * 1000,
    sameSite: "lax",
    httpOnly: false,
  });
  const nextPath = String(req.query.next || "/");
  const safe = nextPath.startsWith("/") ? nextPath : "/";
  const bare = stripLangPrefix(safe.split("?")[0]);
  res.redirect(localizePath(nextLang, bare));
}

module.exports = { localeMiddleware, languageSwitch, COOKIE };
