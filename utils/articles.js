// In-file articles for /articles. No database model.
// published: false keeps a draft off the public listing, the article URL
// and the sitemap. A logged-in admin can still preview the draft.

const SITE_URL = "https://www.snusvillage.com";

const ARTICLES = [
  {
    slug: "white-fox-nicotine-pouches",
    title: "White Fox nicotine pouches at Snus Village",
    seoTitle: "White Fox Nicotine Pouches: Flavours and Strengths | Snus Village",
    description:
      "White Fox at Snus Village: Blue, Double Mint, Peppered Mint and Full Charge, from 4mg to 16mg per pouch. Where to buy in London. Adults 18+ only.",
    published: false,
    publishedAt: "2026-12-28",
    updatedAt: "2026-12-28",
    summary:
      "White Fox flavours and strengths stocked at Snus Village, how the shop strength levels work, and where adults aged 18 and over can buy them.",
    body: [
      {
        paragraphs: [
          "Snus Village is the official London home of White Fox. White Fox is a tobacco-free, all-white nicotine pouch. This guide lists the White Fox flavours and strengths on our shelves, how our strength levels work, and where adults aged 18 and over can buy them.",
        ],
      },
      {
        heading: "White Fox flavours we stock",
        list: ["Blue", "Double Mint", "Peppered Mint", "Full Charge"],
      },
      {
        heading: "Strengths",
        paragraphs: [
          "White Fox runs from 4mg to 16mg of nicotine per pouch. Blue, Double Mint and Peppered Mint cans hold 20 pouches. Full Charge cans hold 15 pouches.",
          "Snus Village groups pouches into four strength levels:",
        ],
        list: [
          "Light: up to 6mg",
          "Normal: over 6mg and under 12mg",
          "Strong: 12–20mg",
          "Extra strong: over 20mg",
        ],
        after: [
          "For example, White Fox Double Mint 8mg is listed as Normal, and White Fox Double Mint 16mg is listed as Strong.",
          {
            parts: [
              { text: "The strength is shown on each product page, and our " },
              { href: "/strength-guide", text: "strength guide" },
              { text: " explains the levels." },
            ],
          },
        ],
      },
      {
        heading: "Price",
        paragraphs: [
          "White Fox cans are £5. You can mix and match cans across brands, and the bundle price is worked out automatically in the cart: 2 for £9, 3 for £12, 5 for £20, 10 for £38, 50 for £180 and 100 for £350.",
        ],
      },
      {
        heading: "Where to buy White Fox",
        paragraphs: [
          "White Fox is sold at the five Snus Village shops: Oxford Street, Edgware Road (89 Edgware Road, W2 2HX), Camden Town, Angel and Soho.",
          "Online, orders are hand delivered within 2 miles of Edgware Road for £4.99, free on orders of 100 or more cans. Pay and Collect is free from Edgware Road only. There is no postal delivery.",
        ],
        cta: { href: "/brand/white-fox", label: "Shop White Fox" },
      },
    ],
  },
];

function allArticles() {
  return ARTICLES.slice();
}

function publishedArticles() {
  return ARTICLES.filter((article) => article.published);
}

function hasPublishedArticles() {
  return publishedArticles().length > 0;
}

function findArticle(slug) {
  const key = String(slug || "")
    .trim()
    .toLowerCase();
  if (!key) return null;
  return ARTICLES.find((article) => article.slug === key) || null;
}

function articlePath(article) {
  return `/articles/${article.slug}`;
}

function articleUrl(article) {
  return `${SITE_URL}${articlePath(article)}`;
}

function isoDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

function sitemapEntries() {
  if (!hasPublishedArticles()) return [];

  const published = publishedArticles();
  const latest = published
    .map((article) => isoDate(article.updatedAt || article.publishedAt))
    .filter(Boolean)
    .sort()
    .pop();

  return [
    {
      loc: "/articles",
      lastmod: latest || "",
      changefreq: "weekly",
      priority: "0.6",
    },
    ...published.map((article) => ({
      loc: articlePath(article),
      lastmod: isoDate(article.updatedAt || article.publishedAt),
      changefreq: "monthly",
      priority: "0.6",
    })),
  ];
}

module.exports = {
  SITE_URL,
  ARTICLES,
  allArticles,
  publishedArticles,
  hasPublishedArticles,
  findArticle,
  articlePath,
  articleUrl,
  sitemapEntries,
};
