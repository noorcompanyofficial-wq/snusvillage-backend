const express = require("express");
const router = express.Router();
const { faqsFor, faqGraph } = require("../utils/siteFacts");
const { deliveryFlags } = require("../utils/deliveryFlags");
const { rewriteLegalValue, shippingPolicyFor, deliveryPage } = require("../utils/legalCopy");
const { shippingPolicyAr, termsAgeAr, faqsAr } = require("../utils/legalCopyAr");
const StoreSettings = require("../models/StoreSettings");

async function currentFlags() {
  const settings = StoreSettings.db.readyState === 1
    ? await StoreSettings.findOne({ key: "store" }).lean()
    : null;
  return deliveryFlags(settings || {});
}

function rewriteAgeCopy(value, flags) {
  return rewriteLegalValue(value, flags);
}

const company = {
  businessName: "Snus Village",
  legalName: "X London Group Ltd",
  companyNumber: "16386545",
  registeredOffice: "164 Honeypot Lane, Stanmore, HA7 1EE",
  email: "hello@snusvillage.com",
  effectiveDate: "19 May 2026",
};

const pages = {
  "/terms-and-conditions": {
    title: "Terms and Conditions",
    metaTitle: "Terms & Conditions | Snus Village",
    description:
      "Read the Snus Village terms and conditions for adult nicotine product orders, age verification, delivery and account use.",
    intro:
      "These Terms and Conditions apply to the Snus Village website and online store operated by X London Group Ltd.",
    sections: [
      {
        heading: "1. About these Terms",
        body: [
          "By accessing the website, creating an account, placing an order or purchasing from us, you agree to be bound by these Terms and Conditions.",
          "In these Terms, Snus Village, we, us and our mean X London Group Ltd. You and your mean the customer, account holder or website user.",
          "If you do not agree to these Terms, you must not use the website or place an order.",
        ],
      },
      {
        heading: "2. Adult-only products and age restriction",
        body: [
          "Snus Village sells nicotine products and related adult-use products. Our website and products are intended only for adults aged 18 years or over.",
        ],
        list: [
          "By using our website or placing an order, you confirm that you are at least 18 years old.",
          "You must not purchase, attempt to purchase, receive or supply products from us on behalf of anyone under 18.",
          "You must not allow anyone under 18 to access your account, use your payment method, or receive products ordered from us.",
          "Nicotine is addictive. Our products are not suitable for minors, non-nicotine users, pregnant or breastfeeding persons, or anyone advised by a healthcare professional not to use nicotine.",
        ],
        after: [
          "We reserve the right to refuse access, refuse service, cancel orders, suspend accounts or request further information where age, identity, payment, fraud, misuse or compliance checks are required.",
        ],
      },
      {
        heading: "3. Age verification through Didit",
        body: [
          "We use Didit as our age verification provider. You may be required to complete an age or identity verification check before we accept, process, dispatch or deliver your order.",
          "Didit may process personal information required to verify your age and identity. Verification may involve date of birth checks, identity document checks, biometric or liveness checks, database checks, or other verification methods made available by Didit.",
          "If verification is incomplete, fails, or we reasonably believe an order may involve an underage person or misuse, we may cancel the order and refund any eligible payment to the original payment method.",
        ],
      },
      {
        heading: "4. Product information and nicotine warning",
        body: [
          "We aim to ensure product descriptions, strengths, flavours, images, prices and availability are accurate. Manufacturers may change packaging, ingredients, labelling, warnings, cans, pouches, flavours or presentation without notice.",
          "Images are for illustration purposes only and may differ from the product received. You are responsible for reading all product packaging, ingredients, warnings, nicotine strength information and usage guidance before using any product.",
          "Our products are not medicines, medical devices or smoking cessation products unless expressly stated. We do not provide medical advice. Products must be kept out of reach of children and pets.",
        ],
      },
      {
        heading: "5. Orders and acceptance",
        body: [
          "When you place an order, you make an offer to buy the products in your basket. An order is accepted only when we confirm acceptance or dispatch. Automated acknowledgements do not always mean your order has been accepted.",
        ],
        list: [
          "We may refuse, cancel or limit an order if age verification is incomplete or fails.",
          "We may refuse, cancel or limit an order if payment is declined, reversed, flagged or suspected to be unauthorised.",
          "We may refuse, cancel or limit an order if stock is unavailable, pricing is incorrect, product information contains an error, or delivery restrictions apply.",
          "We may refuse, cancel or limit an order where we suspect fraud, resale abuse, unlawful activity, misuse of the website or breach of these Terms.",
        ],
      },
      {
        heading: "6. Prices, payment and SumUp",
        body: [
          "Prices are shown in pounds sterling and include VAT where applicable unless stated otherwise. Delivery charges are displayed at checkout before payment is completed.",
          "We use SumUp as our payment gateway. Payment processing is handled securely by SumUp and/or the relevant card or payment network. We do not store full card details on our website.",
          "You confirm that the payment method used belongs to you or that you have permission to use it. We may carry out fraud-prevention checks and may refuse or cancel orders if payment cannot be verified.",
        ],
      },
      {
        heading: "7. Discount codes and promotions",
        body: [
          "Discount codes, offers and promotions may be changed, suspended or withdrawn at any time. Unless expressly stated, discounts cannot be exchanged for cash, may not be combined with other offers, may not apply to all products, and may be limited to selected customers, products or order values.",
          "We reserve the right to cancel orders or remove discounts where a promotion is used in error, fraudulently, unfairly or contrary to its terms.",
        ],
      },
      {
        heading: "8. Delivery and collection",
        body: [
          "We deliver orders ourselves by hand within 2 miles of our Edgware Road shop, and offer free Pay & Collect from Edgware Road only. We do not offer postal delivery. Delivery charges will be shown at checkout where available.",
          "Delivery times are estimates and are not guaranteed unless expressly stated. Orders may be delayed by age verification, payment review, stock checks, incorrect address details, traffic, weather, public holidays, or events outside our reasonable control.",
          "Risk in the products passes to you once we hand the products to you, or you collect them from our Edgware Road shop.",
        ],
      },
      {
        heading: "9. Failed delivery, incorrect addresses and uncollected orders",
        body: [
          "You are responsible for providing a complete and accurate delivery address and postcode. If an order cannot be delivered, is refused, is not collected, or fails because of incomplete information or failed age checks, we may deduct reasonable delivery, handling and administration costs from any refund.",
          "An uncollected or refused order is not automatically treated as a valid cancellation or return request. If an order is handed over at the address provided or cannot be delivered because the delivery information supplied was incorrect, we may not be able to refund or replace the order.",
        ],
      },
      {
        heading: "10. Areas we serve",
        body: [
          "Hand Delivery is available within 2 miles of 89 Edgware Road, London W2 2HX only, and Pay & Collect is from the same address. We do not offer UK-wide postal delivery or international delivery.",
          "If you are outside the hand-delivery area, please visit one of our London shops or call us on +44 7777 222771 and we will try to help.",
        ],
      },
      {
        heading: "11. Cancellations, returns and hygiene-sensitive goods",
        body: [
          "You may have statutory cancellation rights for certain online purchases. However, because our products are nicotine products and may be sealed, consumable, hygiene-sensitive or age-restricted, returns may be limited where products have been opened, used, unsealed, damaged, tampered with or made unsuitable for resale.",
          "To request a return, email hello@snusvillage.com with your order number and reason for return. Returned products must be unopened, unused, sealed where applicable, in original packaging, in resaleable condition and accompanied by proof of purchase.",
          "Unless the product is faulty or incorrect due to our error, you are responsible for return postage. We reserve the right to refuse returns that do not meet this policy or applicable law.",
        ],
      },
      {
        heading: "12. Faulty, damaged or incorrect items",
        body: [
          "If you receive a faulty, damaged or incorrect item, email hello@snusvillage.com as soon as possible with your order number, photos of the item and packaging, and a description of the issue.",
          "If we confirm that the item is faulty, damaged in transit or incorrect due to our error, we may offer a refund, replacement or other appropriate remedy. We may ask you to return the item or keep the packaging while the issue is investigated.",
        ],
      },
      {
        heading: "13. Refunds",
        body: [
          "Approved refunds are normally issued to the original payment method through SumUp or the relevant payment process. Refund timing may depend on SumUp, your bank, your card provider or your payment method.",
          "We may deduct delivery charges, return costs, handling costs or administration costs where permitted by law, including for failed deliveries, refused orders, uncollected orders, incorrect addresses or returns not caused by our error.",
        ],
      },
      {
        heading: "14. Account security and website use",
        body: ["You are responsible for keeping your account login details secure and for all activity under your account. You must not share your account with anyone under 18."],
        list: [
          "You must not use the website for unlawful purposes or to purchase products if you are under 18.",
          "You must not provide false age, identity, payment or delivery information.",
          "You must not interfere with website security or attempt unauthorised access to our systems.",
          "You must not copy, scrape, reproduce or misuse website content without permission.",
        ],
        after: ["We may block access, suspend accounts, cancel orders or take other action where we believe these rules have been breached."],
      },
      {
        heading: "15. Intellectual property",
        body: [
          "All website content, including the Snus Village name, branding, logos, text, images, graphics, page layouts and design elements, belongs to X London Group Ltd, our suppliers or licensors. You may not copy, reproduce, modify, sell, distribute or use our content without written permission.",
        ],
      },
      {
        heading: "16. Liability",
        body: [
          "Nothing in these Terms limits or excludes liability where it would be unlawful to do so. To the fullest extent permitted by law, we are not responsible for indirect losses, loss of profit, loss of business, courier delays, website downtime, incorrect use of products, failure to follow product warnings or instructions, or legal issues caused by importing products into restricted countries.",
          "Our total liability for an order will not exceed the amount paid for that order, except where the law requires otherwise.",
        ],
      },
      {
        heading: "17. Changes to these Terms",
        body: [
          "We may update these Terms from time to time. The latest version will be published on our website with the effective date. Your continued use of the website after changes are published means you accept the updated Terms.",
        ],
      },
      {
        heading: "18. Governing law",
        body: [
          "These Terms are governed by the laws of England and Wales. Any disputes will be subject to the courts of England and Wales, unless consumer protection law gives you the right to bring a claim elsewhere in the UK.",
        ],
      },
      {
        heading: "19. Contact",
        body: ["For questions about these Terms, orders, returns or customer support, contact Snus Village at hello@snusvillage.com."],
      },
    ],
  },
  "/privacy-policy": {
    title: "Privacy Policy",
    metaTitle: "Privacy Policy | Snus Village",
    description:
      "Read how Snus Village handles customer data, orders, age verification, payments, delivery and website privacy.",
    intro:
      "This Privacy Policy explains how X London Group Ltd, trading as Snus Village, collects, uses, stores, shares and protects personal information.",
    sections: [
      {
        heading: "1. About this Privacy Policy",
        body: [
          "This Privacy Policy applies when you use our website, create an account, place an order, contact us or interact with our services.",
          "For UK data protection purposes, X London Group Ltd is the controller of the personal information described in this Privacy Policy.",
        ],
      },
      {
        heading: "2. Contact details for privacy matters",
        body: [
          "If you have any questions about this Privacy Policy or wish to exercise your data protection rights, contact us at hello@snusvillage.com or write to X London Group Ltd, 164 Honeypot Lane, Stanmore, HA7 1EE.",
        ],
      },
      {
        heading: "3. Personal information we collect",
        list: [
          "Account, identity and contact details, including name, date of birth, billing address, delivery address, email address, phone number, login details and customer reference details.",
          "Order and transaction information, including order history, products ordered, basket contents, payment status, delivery tracking, returns, refunds, customer service messages and complaint records.",
          "Age verification information required to verify age and identity through Didit, including verification result, identity document information, liveness or biometric check results, audit logs and compliance evidence where needed.",
          "Payment information processed through SumUp. We do not store full card numbers on our website.",
          "Delivery information used by our own team to hand-deliver your order or prepare it for collection.",
          "Technical and usage information including IP address, browser type, device type, operating system, pages viewed, referring pages, approximate location, cookie identifiers and session data.",
          "Marketing information, where you subscribe or where the law allows.",
        ],
      },
      {
        heading: "4. How we use personal information",
        list: [
          "To operate the website, manage accounts and provide customer service.",
          "To process orders, take payment through SumUp, prepare orders and arrange hand delivery or collection.",
          "To verify age and identity through Didit and prevent underage sales.",
          "To prevent fraud, misuse, unauthorised payments and unlawful activity.",
          "To handle returns, refunds, complaints, disputes and product issues.",
          "To send order confirmations, service messages, delivery updates and customer support replies.",
          "To comply with legal, tax, accounting, age-restriction and regulatory obligations.",
          "To improve our website, products, customer experience, security and business operations.",
          "To send marketing where permitted by law and in line with your preferences.",
        ],
      },
      {
        heading: "5. Lawful bases for processing",
        body: [
          "We process information where necessary for contract performance, legal obligations, legitimate business interests and consent where required.",
          "Legitimate interests may include fraud prevention, website security, customer support, record-keeping, service improvement and protection of our legal position.",
          "You can withdraw consent for certain marketing communications and non-essential cookies at any time.",
        ],
      },
      {
        heading: "6. Age verification through Didit",
        body: [
          "We use Didit to help confirm that customers are aged 18 or over. Didit may process information directly as part of the verification flow and may have its own privacy information explaining how it handles personal data.",
          "We may receive and store the verification outcome and limited audit information needed to prove that a check was completed, failed or requires review.",
          "If verification is incomplete or fails, we may refuse access, cancel an order, request further information or suspend an account.",
        ],
      },
      {
        heading: "7. Payments through SumUp",
        body: [
          "Payments are processed through SumUp. SumUp may collect and process payment information, transaction information, fraud-prevention information and related technical data as necessary to process payments and comply with financial laws.",
          "We receive payment confirmation, transaction references and payment status information. We do not store full payment card details on our website.",
        ],
      },
      {
        heading: "8. Delivery information",
        body: [
          "We do not use postal couriers. Our own team uses your name, delivery address, contact details, order reference and any delivery instructions to hand-deliver your order, contact you about handover, and investigate or resolve delivery issues.",
        ],
      },
      {
        heading: "9. Marketing",
        body: [
          "We may send marketing emails or messages where you have opted in or where the law allows us to contact existing customers about similar products and services.",
          "You can unsubscribe at any time using the unsubscribe link in our messages or by contacting hello@snusvillage.com. We do not sell personal information to advertisers.",
        ],
      },
      {
        heading: "10. Cookies and similar technologies",
        body: [
          "Our website may use cookies and similar technologies to keep the site working, remember basket and login details, understand site performance, improve user experience, support security and, where permitted, support marketing or analytics.",
          "You can manage cookies through your browser settings and through any cookie controls made available on our website.",
        ],
      },
      {
        heading: "11. Sharing personal information",
        body: [
          "We may share personal information with trusted service providers and third parties where necessary, including Didit, SumUp, website hosting providers, IT and security providers, analytics providers, email/SMS providers, fraud-prevention services, professional advisers, insurers, regulators, courts, law enforcement and public authorities where required.",
          "We require service providers to handle personal information appropriately and only for authorised purposes.",
        ],
      },
      {
        heading: "12. International transfers",
        body: [
          "Some providers may process personal information outside the UK. Where this happens, we will take appropriate steps designed to protect the information, such as using UK-approved contractual safeguards, adequacy arrangements or other lawful transfer mechanisms where required.",
        ],
      },
      {
        heading: "13. How long we keep information",
        body: [
          "We keep personal information only for as long as necessary for the purposes described in this Privacy Policy, including to fulfil orders, provide support, comply with legal obligations, resolve disputes, prevent fraud and protect our legal position.",
        ],
        list: [
          "Order, tax and accounting records may be kept for up to 6 years or longer if required by law.",
          "Customer service and complaint records may be kept for as long as needed to resolve the issue and protect our legal position.",
          "Age verification records are kept only as long as necessary for compliance, audit, fraud prevention and legal defence.",
          "Marketing records are kept until you unsubscribe, withdraw consent or the information is no longer needed.",
          "Technical logs and analytics records are kept according to operational and security needs.",
        ],
      },
      {
        heading: "14. Security",
        body: [
          "We use reasonable technical and organisational measures designed to protect personal information against unauthorised access, loss, misuse, alteration or disclosure. No website, payment system or online service can be guaranteed to be completely secure, but we work to keep our systems and providers secure.",
        ],
      },
      {
        heading: "15. Your data protection rights",
        body: [
          "Under UK data protection law, you may have rights to access your personal information, request correction, request deletion, restrict processing, object to processing, request data portability, withdraw consent and complain to the Information Commissioner's Office.",
          "These rights do not always apply in every situation. To exercise your rights, contact hello@snusvillage.com. We may need to verify your identity before responding.",
        ],
      },
      {
        heading: "16. Children",
        body: [
          "Our website and products are not intended for anyone under 18. We do not knowingly sell to under-18s. If we believe a person under 18 has used our website, created an account or placed an order, we may delete relevant information, cancel the order and take steps to prevent further access.",
        ],
      },
      {
        heading: "17. Changes to this Privacy Policy",
        body: ["We may update this Privacy Policy from time to time. The latest version will be published on our website with the effective date."],
      },
    ],
  },
  "/shipping-policy": {
    title: "Shipping Policy",
    metaTitle: "Shipping Policy | Snus Village",
    description:
      "Read the Snus Village shipping policy for hand delivery within 2 miles of Edgware Road, free Pay & Collect, charges and order support.",
    intro:
      "This Shipping Policy explains how Snus Village handles hand delivery, Pay & Collect, delivery charges, age checks and delivery-related issues. We do not offer postal delivery.",
    sections: [
      {
        heading: "1. Overview",
        body: [
          "Snus Village is operated by X London Group Ltd. By placing an order, you agree to this Shipping Policy.",
          "We offer two ways to receive your order: Hand Delivery within 2 miles of our Edgware Road shop, and free Pay & Collect from Edgware Road only. We do not post orders and we do not deliver outside the hand-delivery area.",
        ],
      },
      {
        heading: "2. Hand Delivery",
        body: [
          "Hand Delivery is our own delivery service, carried out by the Snus Village team. It is available for addresses within 2 miles of Snus Village, 89 Edgware Road, London W2 2HX.",
          "Your postcode is checked at checkout. If your address is outside the 2-mile area, hand delivery will not be offered and you can choose Pay & Collect instead, or call us on +44 7777 222771 and we will try to help.",
          "Delivery times are estimates and are not guaranteed. Delivery may be affected by age verification checks, payment review, stock availability, traffic, weather, public holidays, incorrect address details, or events outside our reasonable control.",
        ],
      },
      {
        heading: "3. Pay & Collect",
        body: [
          "Pay & Collect is free from Edgware Road only. Order online and collect from Snus Village, 89 Edgware Road, London W2 2HX. We will confirm when your order is ready, and you may be asked for identification and proof of age when you collect.",
        ],
      },
      {
        heading: "4. Order processing",
        body: ["We aim to prepare orders promptly. Orders may be delayed if placed during weekends, bank holidays, or periods of high demand."],
        list: [
          "Orders may not be prepared until payment has been authorised through SumUp.",
          "Orders may not be prepared until age verification has been completed through Didit where required.",
          "Orders may be delayed if address details are incomplete, stock needs to be checked, or fraud-prevention review is required.",
        ],
      },
      {
        heading: "5. Delivery charges",
        body: [
          "Hand Delivery costs \u00a34.99 for any order, and is free on orders of 100 or more cans. Pay & Collect is free from Edgware Road only.",
          "Delivery charges are displayed at checkout before you complete payment. Charges or free-delivery thresholds may be changed, and any change will be shown at checkout before you pay.",
        ],
      },
      {
        heading: "6. Age-restricted delivery and verification",
        body: [
          "Because our products are intended only for adults aged 18 or over, orders may be subject to online age verification through Didit and/or checks at handover.",
          "Our driver may refuse to hand over an order if age or identity checks cannot be completed, if no eligible adult is available to receive it, or if suitable identification cannot be provided where requested.",
          "If delivery fails because age verification is not completed, we may deduct reasonable delivery, handling and administration costs from any refund where permitted by law.",
        ],
      },
      {
        heading: "7. Delivery updates",
        body: [
          "Hand-delivered orders are not tracked by a postal courier. We will contact you by phone, email or SMS to arrange and confirm handover of your order. Please keep your phone available on the delivery day.",
        ],
      },
      {
        heading: "8. Delivery address",
        body: [
          "You must provide a complete and accurate delivery address and postcode at checkout. Your postcode decides whether hand delivery is available, so please check it carefully.",
          "We are not responsible for delays, failed deliveries or additional costs caused by incorrect, incomplete or outdated address details supplied by you.",
        ],
      },
      {
        heading: "9. Missed deliveries",
        body: [
          "If we attend your address and cannot hand over your order — for example because nobody is available or age checks cannot be completed — we will contact you to rearrange. Repeated failed deliveries may incur a further delivery charge, or the order may be cancelled and refunded minus reasonable costs.",
        ],
      },
      {
        heading: "10. Uncollected orders",
        body: [
          "Pay & Collect orders should be collected within 7 days of us confirming they are ready. If an order is not collected and we cannot reach you, we may cancel it and refund you minus any reasonable handling or administration costs where permitted by law.",
          "An uncollected or refused order is not automatically treated as a valid cancellation or return request.",
        ],
      },
      {
        heading: "11. Missing orders",
        body: [
          "If you believe your order is missing, contact hello@snusvillage.com with your order number. We will check our delivery records and, where an error on our side is confirmed, we may offer a replacement, redelivery or refund.",
        ],
      },
      {
        heading: "12. Damaged items",
        body: [
          "If your order arrives damaged, contact hello@snusvillage.com as soon as possible with your order number, photos of the packaging, photos of the damaged product and a description of the issue.",
          "Please keep the product and packaging until we confirm the next step.",
        ],
      },
      {
        heading: "13. Incorrect items",
        body: [
          "If you receive the wrong item, contact hello@snusvillage.com as soon as possible with your order number, photos of the item received and details of what you ordered. If the error is confirmed, we may offer a replacement, refund or another appropriate solution.",
        ],
      },
      {
        heading: "14. Areas we serve",
        body: [
          "Hand Delivery is available within 2 miles of 89 Edgware Road, London W2 2HX only. Pay & Collect is from the same address. We do not offer UK-wide postal delivery or international delivery.",
        ],
      },
      {
        heading: "15. Order changes and cancellations",
        body: [
          "If you need to cancel or change an order, contact hello@snusvillage.com or call +44 7777 222771 immediately. We prepare orders quickly and cannot guarantee changes or cancellations once an order has been prepared or is out for delivery.",
          "If your order has already been handed over, you may need to follow our returns process.",
        ],
      },
      {
        heading: "16. Contact for delivery support",
        body: ["For delivery questions, missed deliveries, damaged items, missing orders or incorrect orders, contact Snus Village customer service at hello@snusvillage.com or call +44 7777 222771."],
      },
    ],
  },
  "/cookies-policy": {
    title: "Cookies Policy",
    metaTitle: "Cookies Policy | Snus Village",
    description:
      "Read the Snus Village cookies policy for essential cookies, analytics, age verification, payments and delivery tools.",
    effectiveDate: "23 May 2026",
    intro:
      "This Cookies Policy explains how Snus Village uses cookies and similar technologies on its website.",
    sections: [
      {
        heading: "1. About this Cookies Policy",
        body: [
          "This Cookies Policy explains what cookies are, which types of cookies we may use, why we use them, how third parties may use cookies through our website, and how customers can manage their cookie preferences.",
          "For the purposes of this policy, we, us and our refer to X London Group Ltd, trading as Snus Village. You and your refer to the person visiting or using our website.",
          "Cookies and similar technologies may include cookies, pixels, tags, scripts, local storage, session storage, device identifiers and similar technologies that store information on, or access information from, your device.",
        ],
      },
      {
        heading: "2. What are cookies?",
        body: [
          "A cookie is a small text file placed on your computer, smartphone, tablet or other device when you visit a website. Cookies allow a website to recognise a device, remember actions or preferences, support security, operate shopping baskets and understand how the website is used.",
          "Cookies can be session cookies, which usually expire when you close your browser, or persistent cookies, which remain on your device for a set period unless deleted earlier.",
          "Cookies can also be first-party cookies, set by the website you are visiting, or third-party cookies, set by other organisations whose services are used on the website.",
        ],
      },
      {
        heading: "3. Why we use cookies",
        body: [
          "We may use cookies and similar technologies to operate our website, keep the website secure, support account login, maintain basket and checkout functionality, remember age-gate and cookie choices, process payments, support age verification, analyse website performance, improve customer experience and, where permitted, support marketing or advertising.",
          "Because Snus Village sells age-restricted nicotine products, some cookies or similar technologies may be used to help support age-gating, age-verification journeys, fraud prevention and compliance controls.",
        ],
      },
      {
        heading: "4. Types of cookies we may use",
        list: [
          "Strictly necessary cookies are required for the website to work properly. They may be used for security, fraud prevention, basket functionality, checkout, account login, payment processing, age-gate functionality, cookie preference storage and other essential services requested by the user.",
          "Functional cookies help us remember choices you make, such as region, age-gate status, preferred settings or other website preferences.",
          "Analytics and performance cookies help us understand how visitors use our website, such as which pages are visited, how users move around the site, which products are viewed, and whether errors occur.",
          "Marketing and advertising cookies may be used to measure marketing performance, understand campaign effectiveness, show relevant content or help us improve our communications.",
        ],
        after: [
          "Where required by law, we will ask for your consent before setting non-essential analytics, marketing, advertising or functional cookies.",
        ],
      },
      {
        heading: "5. Third-party services",
        body: [
          "We use trusted third-party service providers to help operate our website and services. These providers may set or use cookies or similar technologies where necessary for their services.",
        ],
        list: [
          "Didit is used for age verification and compliance checks.",
          "SumUp is used as a payment gateway and to support secure payment processing.",
          "Postcodes.io is used at checkout to check whether a delivery postcode is within our hand-delivery area.",
        ],
        after: [
          "Third-party providers may process information in accordance with their own privacy notices, cookie policies and legal obligations. We recommend reviewing their policies where relevant.",
        ],
      },
      {
        heading: "6. Age verification cookies and similar technologies",
        body: [
          "We use Didit as our age verification provider. When you use our website, Didit or related verification tools may use cookies, scripts, redirects, local storage or similar technologies to support age verification, security, fraud prevention, identity checks and compliance records.",
          "Age verification is important because our products are intended only for adults aged 18 or over. If age verification technologies are blocked, disabled or unavailable, you may not be able to access certain parts of the website or complete an order.",
        ],
      },
      {
        heading: "7. Payment and checkout cookies",
        body: [
          "We use SumUp as our payment gateway. SumUp and related checkout technologies may use cookies or similar technologies to process payments securely, detect fraud, prevent misuse, maintain transaction security and complete the checkout process.",
          "Payment and security cookies may be strictly necessary for completing a purchase and protecting customers and our business.",
        ],
      },
      {
        heading: "8. Delivery technologies",
        body: [
          "At checkout we check your postcode against our hand-delivery area using a postcode lookup service. That check may use cookies or similar technologies provided by the lookup service.",
          "The postcode lookup provider may apply its own privacy and cookie terms.",
        ],
      },
      {
        heading: "9. Cookie consent",
        body: [
          "Under UK cookie rules, we must tell users when cookies or similar technologies are used, clearly explain what they do and why, and obtain consent for non-essential cookies unless an exemption applies.",
          "We do not require consent for cookies that are strictly necessary to provide the website or service requested by you, such as basket, checkout, security, payment, age-gate or cookie preference cookies.",
          "For non-essential cookies, such as certain analytics, functional, marketing or advertising cookies, we will seek consent where required. Consent should be given by a clear positive action, such as selecting preferences or clicking an acceptance button.",
        ],
      },
      {
        heading: "10. Managing your cookie preferences",
        body: [
          "You can manage your cookie preferences through the cookie banner or cookie settings tool on our website where available.",
          "You may also control cookies through your browser settings. Most browsers allow you to block cookies, delete cookies, or receive alerts before cookies are stored.",
          "If you block or delete cookies, some parts of our website may not work properly. For example, your basket, checkout, account login, age-gate, payment process or cookie choices may not be remembered.",
        ],
      },
      {
        heading: "11. Withdrawing or changing consent",
        body: [
          "Where we rely on consent for non-essential cookies, you can withdraw or change your consent at any time using the cookie preference tool on our website, if available, or by adjusting your browser settings.",
          "Withdrawing consent does not affect the lawfulness of cookies used before consent was withdrawn.",
        ],
      },
      {
        heading: "12. Cookie duration",
        body: [
          "The duration of cookies varies. Some cookies are deleted when you close your browser, while others remain for a defined period unless you delete them earlier.",
          "Where possible, we aim to keep cookies for no longer than necessary for the relevant purpose. Specific cookie durations may be listed in the cookie banner, preference centre or cookie table on our website.",
        ],
      },
      {
        heading: "13. Cookie table",
        list: [
          "Strictly necessary cookies: website security, age-gate, account login, shopping basket, checkout, payment flow, fraud prevention and cookie preference storage. These are usually session cookies or retained for up to 12 months depending on function, and consent is not normally required where strictly necessary.",
          "Age verification cookies: Didit age verification, identity checks, age assurance, compliance and anti-fraud controls. Duration is determined by Didit and our compliance settings.",
          "Payment cookies: SumUp checkout, payment security, transaction processing, fraud prevention and payment authentication. Duration is determined by SumUp and payment/security settings.",
          "Delivery check cookies: postcode lookup and delivery-area checking at checkout. Duration is determined by the lookup provider or our settings.",
          "Functional cookies: remembering preferences and improving website usability. Consent may be required where they are not strictly necessary.",
          "Analytics or performance cookies: understanding website visits, page performance, errors, popular products and customer journeys. Consent is required unless a valid exemption applies.",
          "Marketing or advertising cookies: campaign measurement, advertising performance, retargeting or personalised marketing where used. Consent is required.",
        ],
      },
      {
        heading: "14. Similar technologies",
        body: [
          "In addition to cookies, we may use similar technologies such as pixels, tags, scripts, local storage, session storage, server logs and device identifiers. These technologies can perform similar functions to cookies, including security, fraud prevention, analytics, age verification, payment support and marketing measurement.",
          "Where UK cookie rules apply to these technologies, we will treat them in the same way as cookies.",
        ],
      },
      {
        heading: "15. Do Not Track and browser controls",
        body: [
          "Some browsers offer Do Not Track or similar settings. There is not always a consistent industry standard for how websites should respond to these signals. We will honour legally required consent choices made through our cookie tools, browser settings or other supported controls where technically possible.",
        ],
      },
      {
        heading: "16. Updates to this Cookies Policy",
        body: [
          "We may update this Cookies Policy from time to time to reflect changes to our website, cookies, service providers, technology, legal requirements or business operations.",
          "The latest version will be published on our website with the effective date shown at the top.",
        ],
      },
      {
        heading: "17. Contact us",
        body: [
          "If you have questions about this Cookies Policy or how we use cookies and similar technologies, contact us at hello@snusvillage.com.",
        ],
      },
    ],
  },
};

const customerServiceFaq = {
  title: "Customer Service",
  intro:
    "Find quick answers about orders, delivery, age verification, returns and support for Snus Village customers.",
  email: company.email,
  cards: [
    {
      icon: "fa-box-open",
      title: "Orders",
      text: "Order confirmations, changes and missing order emails.",
      href: "#orders",
    },
    {
      icon: "fa-truck-fast",
      title: "Delivery",
      text: "Hand delivery, missed delivery and delivery address help.",
      href: "#delivery",
    },
    {
      icon: "fa-id-card",
      title: "Age Checks",
      text: "18+ verification and checkout approval support.",
      href: "#age-verification",
    },
    {
      icon: "fa-rotate-left",
      title: "Returns",
      text: "Damaged, incorrect or return request guidance.",
      href: "#returns",
    },
  ],
  sections: [
    {
      id: "orders",
      title: "Orders & Payments",
      items: [
        {
          question: "Where is my order confirmation?",
          answer:
            "Order confirmations are sent to the email address used at checkout. Check your spam or junk folder first. If it still has not arrived, email hello@snusvillage.com with your name, order email and approximate order time.",
        },
        {
          question: "Can I change or cancel my order?",
          answer:
            "Email us as soon as possible. We process orders quickly, so changes are not guaranteed once an order has been prepared or is out for hand delivery.",
        },
        {
          question: "Why did my payment fail?",
          answer:
            "Payments are handled through SumUp. A payment may fail because of bank checks, incorrect card details, insufficient funds or fraud-prevention review. If money appears reserved, your bank or payment provider normally releases it automatically if the payment was not completed.",
        },
      ],
    },
    {
      id: "delivery",
      title: "Delivery & Collection",
      items: [
        {
          question: "How does hand delivery work?",
          answer:
            "We deliver by hand within 2 miles of our Edgware Road shop. We will contact you by phone, email or SMS to arrange handover. There is no postal tracking — if you need an update, contact us with your order number.",
        },
        {
          question: "What if my delivery is late?",
          answer:
            "Delivery estimates can be affected by traffic, bank holidays, weather, address issues, payment review or age verification. If your delivery has not arrived when expected, contact us with your order number.",
        },
        {
          question: "I entered the wrong delivery address. What should I do?",
          answer:
            "Email hello@snusvillage.com immediately. If your order is already out for delivery, we may not be able to change the address. Failed deliveries caused by an incorrect address may have delivery or handling costs deducted where permitted.",
        },
      ],
    },
    {
      id: "age-verification",
      title: "Age Verification",
      items: [
        {
          question: "Why do I need to verify my age?",
          answer:
            "Snus Village sells age-restricted products for adult customers only. We may use Didit to confirm that customers are aged 18 or over before checkout or delivery.",
        },
        {
          question: "What happens if verification fails?",
          answer:
            "If verification is incomplete or fails, we may refuse access, pause checkout, cancel an order, request further information or refund eligible payment to the original payment method.",
        },
        {
          question: "Do you store my full ID document?",
          answer:
            "We aim to store only the verification outcome and limited audit information needed for compliance, fraud prevention and legal record-keeping. Didit may process verification information directly as part of its verification flow.",
        },
      ],
    },
    {
      id: "returns",
      title: "Returns, Damaged & Incorrect Items",
      items: [
        {
          question: "Can I return a product?",
          answer:
            "Some returns may be limited because nicotine products can be sealed, consumable, hygiene-sensitive or age-restricted. Email us before returning anything. Products should be unopened, unused, sealed where applicable and in resaleable condition unless faulty or incorrect.",
        },
        {
          question: "My item arrived damaged. What should I send?",
          answer:
            "Email hello@snusvillage.com with your order number, photos of the outer packaging, photos of the damaged product and a short description. Please keep the packaging until we confirm the next step.",
        },
        {
          question: "I received the wrong item. What now?",
          answer:
            "Contact us as soon as possible with your order number, photos of the item received and details of what you ordered. If the error is confirmed, we may offer a replacement, refund or another appropriate solution.",
        },
      ],
    },
    {
      id: "account",
      title: "Account & Support",
      items: [
        {
          question: "I cannot log in to my account.",
          answer:
            "Use the login page to reset your password if available. If you still cannot access your account, email hello@snusvillage.com from the email address linked to the account.",
        },
        {
          question: "How do I contact customer service?",
          answer:
            "Email hello@snusvillage.com or use the contact form. Include your order number, account email and any screenshots or photos that help explain the issue.",
        },
      ],
    },
  ],
};

router.get("/customer-service", async (req, res) => {
  const flags = await currentFlags();
  res.render("legal/customer-service", {
    title: "Customer Service | Snus Village",
    description:
      "Find Snus Village customer service answers for orders, delivery, age verification, returns and account support.",
    canonical: "https://www.snusvillage.com/customer-service",
    page: rewriteAgeCopy(customerServiceFaq, flags),
    company,
  });
});

router.get("/delivery", async (req, res) => {
  const flags = await currentFlags();
  const page = deliveryPage(flags);
  if (req.lang === "ar") {
    page.title = "التوصيل والاستلام";
    page.intro = "تزور لندن؟ اطلب عبر الإنترنت واستلم من المتجر في Edgware Road. أحضر بطاقة هوية بصورة؛ نتحقق من العمر (18+) عند الاستلام.";
    page.sections = shippingPolicyAr(flags).sections;
  }
  res.render("legal/delivery", {
    title: req.lang === "ar" ? "التوصيل | Snus Village" : "Delivery | Snus Village",
    description: page.intro,
    canonical: `https://www.snusvillage.com${req.lang === "ar" ? "/ar" : ""}/delivery`,
    page,
    flags,
  });
});

router.get("/faq", async (req, res) => {
  const flags = await currentFlags();
  res.render("faq/faq", {
    title: "FAQ | Snus Village",
    description:
      "Answers about Snus Village shops, genuine White Fox and Siberia, can prices, Ignite kits, hand delivery, Pay and Collect, wholesale and the 18+ age check.",
    canonical: "https://www.snusvillage.com/faq",
    faqs: req.lang === "ar" ? faqsAr(flags) : faqsFor(flags),
    pageGraph: faqGraph(flags),
  });
});

Object.entries(pages).forEach(([path, page]) => {
  router.get(path, async (req, res) => {
    const flags = await currentFlags();
    let viewPage = rewriteAgeCopy(page, flags);
    if (path === "/shipping-policy") {
      viewPage = req.lang === "ar" ? shippingPolicyAr(flags) : shippingPolicyFor(flags);
    }
    if (path === "/terms-and-conditions") {
      viewPage = {
        ...viewPage,
        sections: viewPage.sections.map((section) => {
          if (section.heading === "8. Delivery and collection") {
            return {
              ...section,
              body: [
                flags.postalEnabled
                  ? "We offer hand delivery within 2 miles of Edgware Road, free Pay and Collect from Edgware Road, and UK postal delivery for nicotine pouches."
                  : "We deliver orders ourselves by hand within 2 miles of our Edgware Road shop, and offer free Pay and Collect from Edgware Road only.",
                flags.bahrainEnabled
                  ? "When Bahrain delivery is switched on, eligible nicotine pouch orders can be sent to Bahrain. Bahrain customs duty, excise tax and VAT are charged by Bahrain Customs and paid by you on delivery."
                  : "We do not offer international postal delivery.",
                "Visiting London? Order online and collect in store at Edgware Road. Bring photo ID; we check age (18+) at collection.",
                "Delivery times are estimates and are not guaranteed unless expressly stated. Orders may be delayed by age checks, payment review, stock checks, incorrect address details, traffic, weather, public holidays, or events outside our reasonable control.",
                "Risk in the products passes to you once we hand the products to you, or you collect them from our Edgware Road shop.",
              ],
            };
          }
          if (section.heading === "10. Areas we serve") {
            return {
              ...section,
              body: [
                flags.postalEnabled
                  ? "Hand Delivery is available within 2 miles of 89 Edgware Road, London W2 2HX. Pay and Collect is from the same address. UK postal delivery is available for nicotine pouches."
                  : "Hand Delivery is available within 2 miles of 89 Edgware Road, London W2 2HX only, and Pay and Collect is from the same address.",
                flags.bahrainEnabled
                  ? "Bahrain delivery is available for eligible nicotine pouch orders when that option is switched on."
                  : "We do not offer international postal delivery.",
                "If you are outside the hand-delivery area, you can use Pay and Collect at Edgware Road, visit one of our London shops, or call us on +44 7777 222771.",
              ],
            };
          }
          return section;
        }),
      };
      if (req.lang === "ar") {
        const age = termsAgeAr(flags);
        viewPage.title = "الشروط والأحكام";
        viewPage.intro = "تنطبق هذه الشروط والأحكام على موقع ومتجر Snus Village الذي تديره X London Group Ltd.";
        viewPage.sections = viewPage.sections.map((section) => {
          if (String(section.heading || "").startsWith("3.")) return age;
          return section;
        });
      }
    }
    res.render("legal/policy", {
      title: viewPage.metaTitle || `${viewPage.title} | Snus Village`,
      description: viewPage.description || viewPage.intro,
      canonical: `https://www.snusvillage.com${path}`,
      page: viewPage,
      company,
    });
  });
});

module.exports = router;
