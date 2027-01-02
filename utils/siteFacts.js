const SITE_URL = "https://www.snusvillage.com";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const COMPANY = {
  brand: "Snus Village",
  legalName: "X London Group Ltd",
  companyNumber: "16386545",
  registeredOffice: "164 Honeypot Lane, Stanmore, HA7 1EE",
  email: "hello@snusvillage.com",
  telephone: "+44 7777 222771",
};

const SOCIALS = [
  "https://www.instagram.com/snusvillage.uk/",
  "https://www.facebook.com/profile.php?id=61574431891818",
  "https://x.com/SnusVillage",
  "https://www.youtube.com/@SnusVillage",
  "https://www.linkedin.com/in/snus-village-bb7154410/",
  "https://www.snapchat.com/add/svg.village",
];

// Only fields confirmed on the site or given for this page.
// Street numbers, hours, phones and map pins that are not confirmed are omitted.
const SHOPS = [
  {
    area: "Edgware Road",
    streetAddress: "89 Edgware Road",
    postalCode: "W2 2HX",
    localityNote: "London",
    opens: "10:00",
    closes: "01:30",
    hoursText: "10:00am to 1:30am, every day",
    note: "Flagship shop and Pay & Collect point, a short walk from Marble Arch.",
  },
  {
    area: "Oxford Street",
    localityNote: "Oxford Street, London",
    opens: "09:30",
    closes: "23:45",
    hoursText: "9:30am to 11:45pm, every day",
    note: "On London's most famous shopping street.",
  },
  {
    area: "Camden Town",
    localityNote: "Camden Town, London",
    note: "North London.",
  },
  {
    area: "Angel",
    localityNote: "Islington, London",
    note: "Islington.",
  },
  {
    area: "Soho",
    localityNote: "Central London",
    note: "In the heart of the West End.",
  },
];

const FAQS = [
  {
    question: "What is Snus Village?",
    answer:
      "Snus Village is a specialist tobacco-free nicotine pouch store in London, and the official London home of White Fox and Siberia. It sells genuine products only, to adults aged 18 and over. The shop stocks about 13 pouch brands, and also sells Ignite vapes.",
  },
  {
    question: "Are the products genuine?",
    answer:
      "Yes. Snus Village sells genuine products only, including genuine White Fox and Siberia.",
  },
  {
    question: "Where can I buy White Fox in London?",
    answer:
      "White Fox is sold at the five Snus Village shops: Oxford Street, Edgware Road (89 Edgware Road, W2 2HX), Camden Town, Angel and Soho. It is also on snusvillage.com for hand delivery within 2 miles of Edgware Road, or free Pay and Collect from Edgware Road.",
  },
  {
    question: "Where can I buy Siberia in London?",
    answer:
      "Siberia is sold at the same five Snus Village shops, and online for hand delivery within 2 miles of Edgware Road or Pay and Collect from Edgware Road. Snus Village is the official London home of Siberia and White Fox.",
  },
  {
    question: "How much is a can?",
    answer:
      "A standard can is £5. Mix and match across those cans is 2 for £9, 3 for £12, 5 for £20, 10 for £38, 50 for £180 and 100 for £350. Siberia Red is £7.99 and is not included in the can bundles.",
  },
  {
    question: "How much are Ignite vapes?",
    answer:
      "An Ignite P15 kit is £5.99 and an Ignite P45 kit is £7.99. Ignite P15 pods are £3.99 and Ignite P45 pods are £4.99. Ignite items are not part of the can bundles.",
  },
  {
    question: "Do you post orders?",
    answer:
      "No. Snus Village does not offer postal delivery. Orders are hand delivered within 2 miles of the Edgware Road shop, or collected from Edgware Road.",
  },
  {
    question: "How does hand delivery work?",
    answer:
      "Hand delivery is £4.99 for any order within 2 miles of 89 Edgware Road, London W2 2HX. It is free when the order has 100 or more cans. The postcode is checked at checkout.",
  },
  {
    question: "Where can I collect an order?",
    answer:
      "Pay and Collect is free from the Edgware Road shop only: 89 Edgware Road, London, W2 2HX.",
  },
  {
    question: "Do you sell wholesale?",
    answer:
      "Yes. Trade buyers apply at snusvillage.com/wholesale. The application is reviewed, and trade prices are sent after approval.",
  },
  {
    question: "Do I have to be 18?",
    answer:
      "Yes. Snus Village sells to adults aged 18 and over only. Age is checked at checkout. Nicotine is addictive. The site does not make health claims.",
  },
  {
    question: "Who runs Snus Village?",
    answer:
      "Snus Village is operated by X London Group Ltd, company number 16386545. The registered office is 164 Honeypot Lane, Stanmore, HA7 1EE. Email hello@snusvillage.com or call +44 7777 222771.",
  },
];

function shopAddress(shop) {
  const address = {
    "@type": "PostalAddress",
    addressLocality: "London",
    addressCountry: "GB",
  };
  if (shop.streetAddress) address.streetAddress = shop.streetAddress;
  if (shop.postalCode) address.postalCode = shop.postalCode;
  return address;
}

function shopNode(shop) {
  const node = {
    "@type": ["Store", "LocalBusiness"],
    "@id": `${SITE_URL}/about#${shop.area.toLowerCase().replace(/\s+/g, "-")}`,
    name: `Snus Village ${shop.area}`,
    url: `${SITE_URL}/about`,
    parentOrganization: { "@id": `${SITE_URL}/#organization` },
    address: shopAddress(shop),
  };
  if (shop.opens && shop.closes) {
    node.openingHoursSpecification = [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: DAYS,
        opens: shop.opens,
        closes: shop.closes,
      },
    ];
  }
  return node;
}

function organizationNode() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: COMPANY.brand,
    legalName: COMPANY.legalName,
    url: SITE_URL,
    email: COMPANY.email,
    telephone: COMPANY.telephone,
    identifier: {
      "@type": "PropertyValue",
      name: "Company number",
      value: COMPANY.companyNumber,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: "164 Honeypot Lane",
      addressLocality: "Stanmore",
      postalCode: "HA7 1EE",
      addressCountry: "GB",
    },
    sameAs: SOCIALS,
  };
}

function siteGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [organizationNode(), ...SHOPS.map(shopNode)],
  };
}

function faqGraph(flags) {
  const faqs = faqsFor(flags);
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode(),
      ...SHOPS.map(shopNode),
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/faq#faq`,
        url: `${SITE_URL}/faq`,
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
      breadcrumbNode([
        { name: "Home", path: "/" },
        { name: "FAQ", path: "/faq" },
      ]),
    ],
  };
}

function aboutGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode(),
      ...SHOPS.map(shopNode),
      breadcrumbNode([
        { name: "Home", path: "/" },
        { name: "About", path: "/about" },
      ]),
    ],
  };
}

function breadcrumbNode(crumbs) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${crumb.path}`,
    })),
  };
}

function productBreadcrumb(product, canonical, brandUrl) {
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
  ];
  if (product.brand && brandUrl) {
    crumbs.push({ name: String(product.brand), path: brandUrl });
  }
  crumbs.push({ name: String(product.name || "Product"), path: "" });
  const node = breadcrumbNode(crumbs);
  const last = node.itemListElement[node.itemListElement.length - 1];
  last.item = canonical;
  return node;
}

function shopLines() {
  return SHOPS.map((shop) => {
    const place = shop.streetAddress
      ? `${shop.streetAddress}, London${shop.postalCode ? `, ${shop.postalCode}` : ""}`
      : shop.localityNote;
    const hours = shop.hoursText ? ` Open ${shop.hoursText}.` : "";
    return `- ${shop.area}: ${place}.${hours} ${shop.note}`;
  }).join("\n");
}

function visitorSentence() {
  return "Visiting London? Order online and collect in store at Edgware Road. Bring photo ID; we check age (18+) at collection. If you're taking products abroad, check the rules of your destination country.";
}

function bahrainSentence(flags) {
  if (!flags || !flags.bahrainEnabled) return "";
  const courier = flags.bahrainCourierName ? ` The courier is ${flags.bahrainCourierName}.` : "";
  const fee =
    flags.bahrainShippingFee == null
      ? " The Bahrain shipping price is shown at checkout once it has been set."
      : ` Bahrain shipping is £${Number(flags.bahrainShippingFee).toFixed(2)}.`;
  return ` Bahrain delivery is available for nicotine pouches of 20mg per pouch or less, up to 20 cans.${fee}${courier} Bahrain customs duty, excise tax and VAT are charged by Bahrain Customs and paid by you on delivery.`;
}

function deliverySentence(flags) {
  const visitor = visitorSentence();
  const bahrain = bahrainSentence(flags);
  if (flags && flags.postalEnabled) {
    return `UK postal delivery for nicotine pouches is by Royal Mail Tracked 48, usually 2 to 3 working days after dispatch. That timing is Royal Mail's estimate, not a guarantee. Postage is £5.99, or free when the order has 10 or more cans, including Siberia Red. If Royal Mail's age check on delivery fails, the goods are refunded minus postage. Ignite vapes cannot be posted. Hand delivery is £4.99 within 2 miles of Edgware Road, free on 100 or more cans. Pay and Collect is free from Edgware Road only. ${visitor}${bahrain}`;
  }
  return `Hand delivery is £4.99 within 2 miles of Edgware Road, free on 100 or more cans. Pay and Collect is free from Edgware Road only. There is no UK postal delivery. ${visitor}${bahrain}`;
}

function faqsFor(flags) {
  return FAQS.map((item) => {
    if (item.question === "Do you post orders?") {
      return {
        question: item.question,
        answer: flags && flags.bahrainEnabled
          ? `${flags.postalEnabled ? "Yes, for nicotine pouches to addresses in England, Scotland, Wales and Northern Ireland, and to Bahrain when that option is switched on. UK postage is £5.99, or free on 10 or more cans, including Siberia Red. If Royal Mail's age check on delivery fails, the goods are refunded minus postage." : "UK orders are not posted. Bahrain delivery is available for eligible nicotine pouch orders."} Bahrain orders are nicotine pouches only, 20mg per pouch or less, maximum 20 cans. Bahrain customs duty, excise tax and VAT are paid by you on delivery.`
          : flags && flags.postalEnabled
            ? "Yes, for nicotine pouches to addresses in England, Scotland, Wales and Northern Ireland. We use Royal Mail Tracked 48. Postage is £5.99, or free on 10 or more cans, including Siberia Red. If Royal Mail's age check on delivery fails, the goods are refunded minus postage. Ignite vapes cannot be posted. We do not post to BFPO, the Channel Islands, the Isle of Man, or outside the UK."
            : item.answer,
      };
    }
    if (item.question === "Do I have to be 18?" && flags && flags.yotiEnabled) {
      return {
        question: item.question,
        answer: "Yes. Snus Village sells to adults aged 18 and over only. A Yoti age check is required before payment. You only need to verify your age once per account. Guests verify each order. Nicotine is addictive. The site does not make health claims.",
      };
    }
    if (item.question === "Where can I collect an order?") {
      return {
        question: item.question,
        answer: "Pay and Collect is free from the Edgware Road shop only: 89 Edgware Road, London, W2 2HX. Visiting London? Order online and collect in store at Edgware Road. Bring photo ID; we check age (18+) at collection.",
      };
    }
    return item;
  });
}

function llmsText(flags) {
  return `Snus Village is a specialist tobacco-free nicotine pouch store in London, the official London home of White Fox and Siberia. It sells genuine products only, to adults aged 18 and over. It stocks about 13 pouch brands.

Shops: Edgware Road at 89 Edgware Road, London, W2 2HX, open 10:00am to 1:30am daily; Oxford Street, open 9:30am to 11:45pm daily; Camden Town; Angel in Islington; Soho.

Standard cans are £5, or 2 for £9, 3 for £12 and 5 for £20 (also 10 for £38, 50 for £180 and 100 for £350). Siberia Red is £7.99 and is outside those bundles. Ignite P15 kits are £5.99 and Ignite P45 kits are £7.99. Ignite P15 pods are £3.99 and Ignite P45 pods are £4.99. Ignite items are outside the can bundles.

${deliverySentence(flags)} Trade buyers apply at ${SITE_URL}/wholesale. Nicotine is addictive. This site makes no health claims.

Operated by ${COMPANY.legalName}, company ${COMPANY.companyNumber}, registered office ${COMPANY.registeredOffice}.

Full notes: ${SITE_URL}/llms-full.txt
About: ${SITE_URL}/about
FAQ: ${SITE_URL}/faq
`;
}

function llmsFullText(flags) {
  return `# Snus Village

${llmsText(flags)}
## Shops

${shopLines()}

Phone and WhatsApp: ${COMPANY.telephone}.

## Prices

- Standard nicotine pouch cans: £5 each.
- Mix and match on those cans: 2 for £9, 3 for £12, 5 for £20, 10 for £38, 50 for £180, 100 for £350.
- Siberia Red: £7.99. It is not included in the can bundles.
- Ignite P15 kit: £5.99. Ignite P45 kit: £7.99.
- Ignite P15 pods: £3.99. Ignite P45 pods: £4.99.
- Ignite vapes are outside the can bundles.
- Hand delivery: £4.99, free when the order contains 100 or more cans.
- Pay and Collect from Edgware Road: free.

## Buying

- Hand delivery is only within 2 miles of 89 Edgware Road, London, W2 2HX. The postcode is checked at checkout.
- Pay and Collect is from the Edgware Road shop only.
- ${flags && flags.postalEnabled ? "Nicotine pouches can be posted within the UK by Royal Mail Tracked 48. Postage is free on 10 or more cans, including Siberia Red. Ignite vapes cannot be posted." : "Snus Village does not post UK orders."}
- Visiting London? Order online and collect in store at Edgware Road. Bring photo ID; we check age (18+) at collection.
- ${flags && flags.bahrainEnabled ? "Bahrain delivery is available for eligible nicotine pouch orders." : "Bahrain delivery is not offered."}
- Wholesale and trade: apply at ${SITE_URL}/wholesale. Trade prices are sent after approval.
- Sales are for adults aged 18 and over. ${flags && flags.yotiEnabled ? "You only need to verify your age once per account." : "Age is checked at checkout."}
- Nicotine is addictive. Snus Village does not make health claims.

## Company

- Brand: ${COMPANY.brand}
- Legal entity: ${COMPANY.legalName}
- Company number: ${COMPANY.companyNumber}
- Registered office: ${COMPANY.registeredOffice}
- Email: ${COMPANY.email}
- Phone: ${COMPANY.telephone}

## Social profiles already published on the site

${SOCIALS.map((url) => `- ${url}`).join("\n")}

## Pages

- ${SITE_URL}/
- ${SITE_URL}/shop
- ${SITE_URL}/about
- ${SITE_URL}/faq
- ${SITE_URL}/wholesale
- ${SITE_URL}/contact
- ${SITE_URL}/shipping-policy
`;
}

module.exports = {
  SITE_URL,
  COMPANY,
  SOCIALS,
  SHOPS,
  FAQS,
  faqsFor,
  siteGraph,
  faqGraph,
  aboutGraph,
  breadcrumbNode,
  productBreadcrumb,
  llmsText,
  llmsFullText,
};
