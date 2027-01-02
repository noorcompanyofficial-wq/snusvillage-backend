const fs = require("fs");
const path = require("path");

const LOCALES = {
  en: JSON.parse(fs.readFileSync(path.join(__dirname, "../locales/en.json"), "utf8")),
  ar: JSON.parse(fs.readFileSync(path.join(__dirname, "../locales/ar.json"), "utf8")),
};

const ARAB_LEAGUE = new Set([
  "DZ", "BH", "KM", "DJ", "EG", "IQ", "JO", "KW", "LB", "LY", "MR", "MA",
  "OM", "PS", "QA", "SA", "SO", "SD", "SY", "TN", "AE", "YE",
]);

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora|pinterest|redditbot|applebot|semrush|ahrefs|mj12bot|dotbot|yandex|baidu|duckduck|ia_archiver|linkedinbot|twitterbot|whatsapp|telegrambot|google-inspectiontool|storebot|petalbot/i;

function lookup(dict, key) {
  return String(key || "")
    .split(".")
    .reduce((acc, part) => (acc && acc[part] != null ? acc[part] : null), dict);
}

function t(lang, key, vars) {
  const table = LOCALES[lang] || LOCALES.en;
  let value = lookup(table, key);
  if (value == null) value = lookup(LOCALES.en, key);
  if (value == null) return key;
  let text = String(value);
  if (vars && typeof vars === "object") {
    Object.keys(vars).forEach((name) => {
      text = text.replace(new RegExp(`\\{${name}\\}`, "g"), String(vars[name]));
    });
  }
  return text;
}

function isBot(req) {
  return BOT_RE.test(String(req.get("user-agent") || ""));
}

function countryFromRequest(req) {
  const headers = [
    "cf-ipcountry",
    "x-vercel-ip-country",
    "cloudfront-viewer-country",
    "x-appengine-country",
    "x-country-code",
    "x-geo-country",
  ];
  for (const name of headers) {
    const value = String(req.get(name) || "")
      .trim()
      .toUpperCase();
    if (value && value !== "XX" && value !== "T1") return value;
  }
  return "";
}

function prefersArabic(req) {
  const country = countryFromRequest(req);
  if (country && ARAB_LEAGUE.has(country)) return true;
  if (country) return false;
  const accept = String(req.get("accept-language") || "").toLowerCase();
  return /(^|,)\s*ar\b/.test(accept);
}

function stripLangPrefix(pathname) {
  if (pathname === "/ar") return "/";
  if (pathname.startsWith("/ar/")) return pathname.slice(3) || "/";
  return pathname;
}

function localizePath(lang, pathname) {
  const clean = stripLangPrefix(pathname || "/");
  if (lang !== "ar") return clean;
  return clean === "/" ? "/ar" : `/ar${clean}`;
}

function shouldSkip(pathname) {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/css") ||
    pathname.startsWith("/js") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/videos") ||
    pathname.startsWith("/fonts") ||
    pathname.startsWith("/lang/") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname.startsWith("/llms")
  );
}

module.exports = {
  LOCALES,
  ARAB_LEAGUE,
  t,
  isBot,
  countryFromRequest,
  prefersArabic,
  stripLangPrefix,
  localizePath,
  shouldSkip,
};
