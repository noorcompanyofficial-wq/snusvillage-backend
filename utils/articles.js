// In-file articles for /articles. No database model.
// published: false keeps a draft off the public listing, the article URL
// and the sitemap. A logged-in admin can still preview the draft.

const SITE_URL = "https://www.snusvillage.com";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const ARTICLES = [
  {
    slug: "white-fox-nicotine-pouches",
    title: "White Fox nicotine pouches at Snus Village",
    seoTitle: "White Fox Nicotine Pouches: Flavours and Strengths | Snus Village",
    description:
      "White Fox at Snus Village: Blue, Double Mint, Peppered Mint and Full Charge, from 4mg to 16mg per pouch. Where to buy in London. Adults 18+ only.",
    published: true,
    publishedAt: "2026-12-30",
    updatedAt: "2026-12-30",
    summary:
      "Use this guide to pick a White Fox flavour and strength, then open the matching product page.",
    body: [
      {
        paragraphs: [
          "Snus Village is the official London home of White Fox. White Fox is a tobacco-free, all-white nicotine pouch. The table below lists each flavour and strength on the product pages, with a link to that can.",
        ],
      },
      {
        heading: "Flavours and strengths",
        paragraphs: [
          "Blue, Double Mint and Peppered Mint are sold in 4mg, 8mg, 12mg and 16mg. Full Charge is sold in 16mg. The shop labels 4mg as Light, 8mg as Normal, and 12mg and 16mg as Strong.",
        ],
        table: {
          headers: ["Flavour", "Strength", "Shop level", "Pouches per can"],
          rows: [
            ["Blue", { href: "/products/white-fox-4-mg-blue", text: "4mg" }, "Light", "20"],
            ["Blue", { href: "/products/white-fox-8-mg-blue", text: "8mg" }, "Normal", "20"],
            ["Blue", { href: "/products/white-fox-12-mg-blue", text: "12mg" }, "Strong", "20"],
            ["Blue", { href: "/products/white-fox-blue", text: "16mg" }, "Strong", "20"],
            ["Double Mint", { href: "/products/white-fox-4-mg-double-mint", text: "4mg" }, "Light", "20"],
            ["Double Mint", { href: "/products/white-fox-8-mg-double-mint", text: "8mg" }, "Normal", "20"],
            ["Double Mint", { href: "/products/white-fox-12-mg-double-mint", text: "12mg" }, "Strong", "20"],
            ["Double Mint", { href: "/products/white-fox-double-mint", text: "16mg" }, "Strong", "20"],
            ["Peppered Mint", { href: "/products/white-fox-4-mg-peppered-mint", text: "4mg" }, "Light", "20"],
            ["Peppered Mint", { href: "/products/white-fox-8-mg-peppered-mint", text: "8mg" }, "Normal", "20"],
            ["Peppered Mint", { href: "/products/white-fox-12-mg-peppered-mint", text: "12mg" }, "Strong", "20"],
            ["Peppered Mint", { href: "/products/white-fox-peppered-mint", text: "16mg" }, "Strong", "20"],
            ["Full Charge", { href: "/products/white-fox-full-charge", text: "16mg" }, "Strong", "15"],
          ],
        },
        after: [
          {
            parts: [
              { text: "The strength is shown on each product page, and our " },
              { href: "/strength-guide", text: "strength guide" },
              { text: " explains the shop levels." },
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
          "Online, orders are hand delivered within 2 miles of Edgware Road for £4.99, free on orders of 100 or more cans. Pay & Collect is free from Edgware Road only. There is no postal delivery.",
        ],
        cta: { href: "/brand/white-fox", label: "Shop White Fox" },
      },
    ],
    faqs: [
      {
        question: "Which White Fox strengths does Snus Village sell?",
        answer:
          "Blue, Double Mint and Peppered Mint are sold in 4mg, 8mg, 12mg and 16mg. Full Charge is sold in 16mg.",
      },
      {
        question: "How many pouches are in a White Fox can?",
        answer:
          "Blue, Double Mint and Peppered Mint cans hold 20 pouches. Full Charge cans hold 15 pouches.",
      },
      {
        question: "Are White Fox pouches tobacco-free?",
        answer:
          "Yes. White Fox is a tobacco-free, all-white nicotine pouch. Sales are for adults aged 18 and over.",
      },
      {
        question: "Can I collect a White Fox order?",
        answer:
          "Pay & Collect is free from Edgware Road only. Hand delivery is within 2 miles of Edgware Road. There is no postal delivery.",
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

function formatArticleDate(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return "";
  return `${Number(match[3])} ${month} ${match[1]}`;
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
  formatArticleDate,
  sitemapEntries,
};
