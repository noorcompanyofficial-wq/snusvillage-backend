const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const {
  SITE_URL,
  publishedArticles,
  hasPublishedArticles,
  findArticle,
  articleUrl,
  formatArticleDate,
} = require("../utils/articles");
const { breadcrumbNode } = require("../utils/siteFacts");

const router = express.Router();

const ADMIN_ROLES = ["owner", "admin", "manager", "fulfilment", "support", "product_manager"];

function notFound(res) {
  return res.status(404).render("404", {
    title: "Page Not Found",
    robots: "noindex, nofollow",
  });
}

async function viewerIsAdmin(req) {
  const sessionUser = req.session?.user;
  if (!sessionUser?._id) return false;

  if (mongoose.connection.readyState !== 1) {
    return ADMIN_ROLES.includes(sessionUser.role);
  }

  try {
    const user = await User.findById(sessionUser._id);
    if (!user || !ADMIN_ROLES.includes(user.role)) return false;
    req.session.user = user;
    return true;
  } catch (err) {
    console.log("Article admin check error:", err.message);
    return false;
  }
}

function articleGraph(article) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbNode([
        { name: "Home", path: "/" },
        { name: "Articles", path: "/articles" },
        { name: article.title, path: `/articles/${article.slug}` },
      ]),
      {
        "@type": "Article",
        headline: article.title,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt || article.publishedAt,
        description: article.description,
        mainEntityOfPage: articleUrl(article),
        publisher: {
          "@type": "Organization",
          name: "Snus Village",
          url: SITE_URL,
        },
      },
      ...(article.faqs && article.faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: article.faqs.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            },
          ]
        : []),
    ],
  };
}

router.get("/", (req, res) => {
  const articles = publishedArticles();
  const comingSoon = !hasPublishedArticles();

  res.render("articles/index", {
    title: "Articles | Snus Village",
    description: comingSoon
      ? "Guides from Snus Village are coming soon. Adults 18+ only."
      : "Factual guides from Snus Village for adults aged 18 and over.",
    canonical: `${SITE_URL}/articles`,
    robots: comingSoon ? "noindex, follow" : "index, follow",
    articles,
    comingSoon,
    formatArticleDate,
    pageGraph: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbNode([
          { name: "Home", path: "/" },
          { name: "Articles", path: "/articles" },
        ]),
      ],
    },
  });
});

router.get("/:slug", async (req, res) => {
  const article = findArticle(req.params.slug);
  if (!article) return notFound(res);

  const preview = !article.published;
  if (preview && !(await viewerIsAdmin(req))) {
    return notFound(res);
  }

  if (preview) {
    res.set("X-Robots-Tag", "noindex, nofollow");
  }

  res.render("articles/article", {
    title: article.seoTitle || `${article.title} | Snus Village`,
    description: article.description,
    canonical: articleUrl(article),
    robots: preview ? "noindex, nofollow" : "index, follow",
    article,
    preview,
    pageGraph: articleGraph(article),
    formatArticleDate,
  });
});

module.exports = router;
