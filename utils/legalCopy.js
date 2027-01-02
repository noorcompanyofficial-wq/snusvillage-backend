function ageCopy(flags) {
  if (flags?.yotiEnabled) {
    return {
      heading: "3. Age verification",
      provider: "Yoti",
      termsBody: [
        "You only need to verify your age once per account. A passed Yoti age check is kept on the account and reused for later orders, as long as the name on the order matches the verified name. Guests complete a Yoti age check for each order, or can create an account to keep the pass.",
        "Yoti may process personal information needed to confirm that you are 18 or over, such as a date of birth or identity document check. We store the check result and the verified name. We do not store ID images.",
        "If verification is incomplete, fails, or we reasonably believe an order may involve an underage person or misuse, we may cancel the order and refund any eligible payment to the original payment method.",
      ],
      privacyCollect:
        "Age verification information needed to confirm age through Yoti, including the verification result, verified name, audit logs and compliance evidence where needed. We do not store ID images.",
      privacyUse: "To verify age through Yoti and prevent underage sales.",
      privacyHeading: "6. Age verification through Yoti",
      privacyBody: [
        "We use Yoti to confirm that customers are aged 18 or over. You only need to verify once per account. Yoti may process information directly as part of the verification flow and may have its own privacy information explaining how it handles personal data.",
        "We store the verification outcome, the verified name and limited audit information needed to prove that a check was completed, failed or requires review. We do not store ID images.",
        "If verification is incomplete or fails, we may refuse access, cancel an order, request further information or suspend an account.",
      ],
      shareList:
        "We may share personal information with trusted service providers and third parties where necessary, including Yoti, SumUp, website hosting providers, IT and security providers, analytics providers, email/SMS providers, fraud-prevention services, professional advisers, insurers, regulators, courts, law enforcement and public authorities where required.",
      cookiesList: "Yoti is used for age verification and compliance checks.",
      cookiesBody: [
        "We use Yoti as our age verification provider. When you complete a check, Yoti or related verification tools may use cookies, scripts, redirects, local storage or similar technologies to support age verification, security, fraud prevention, identity checks and compliance records.",
        "Age verification is important because our products are intended only for adults aged 18 or over. If age verification technologies are blocked, disabled or unavailable, you may not be able to complete an order.",
      ],
      cookiesTable:
        "Age verification cookies: Yoti age verification, identity checks, age assurance, compliance and anti-fraud controls. Duration is determined by Yoti and our compliance settings.",
      shippingProcess: "Orders may not be prepared until the Yoti age check has been completed where required.",
      shippingAge:
        "Because our products are intended only for adults aged 18 or over, orders need a Yoti age check before payment and may also be checked at handover or collection.",
      faqWhy:
        "Snus Village sells age-restricted products for adult customers only. You only need to verify your age once per account. Guests complete a Yoti age check for each order.",
      faqStore:
        "We store the verification outcome, the verified name and limited audit information needed for compliance, fraud prevention and legal record-keeping. We do not store ID images. Yoti may process verification information directly as part of its verification flow.",
    };
  }

  return {
    heading: "3. Age checks",
    provider: "",
    termsBody: [
      "You must confirm that you are 18 or over at checkout. We may ask for photo ID when we hand over an order or when you collect it.",
      "If we cannot confirm that you are 18 or over, we may cancel the order and refund any eligible payment to the original payment method.",
    ],
    privacyCollect:
      "Age confirmation details, including the checkout confirmation that you are 18 or over and any ID check made at handover or collection.",
    privacyUse: "To confirm that customers are 18 or over and prevent underage sales.",
    privacyHeading: "6. Age checks",
    privacyBody: [
      "You confirm that you are 18 or over at checkout. We may ask for photo ID at handover or collection.",
      "If we cannot confirm your age, we may refuse access, cancel an order, request further information or suspend an account.",
    ],
    shareList:
      "We may share personal information with trusted service providers and third parties where necessary, including SumUp, website hosting providers, IT and security providers, analytics providers, email/SMS providers, fraud-prevention services, professional advisers, insurers, regulators, courts, law enforcement and public authorities where required.",
    cookiesList: "Age confirmation at checkout is used to support age checks.",
    cookiesBody: [
      "When you confirm that you are 18 or over, we may use cookies or similar technologies to remember that confirmation for the current visit.",
      "Age checks are important because our products are intended only for adults aged 18 or over. If those technologies are blocked, you may still be asked to confirm your age again.",
    ],
    cookiesTable:
      "Age confirmation cookies: remembering the checkout age confirmation and related compliance records.",
    shippingProcess: "Orders may not be prepared until you have confirmed that you are 18 or over.",
    shippingAge:
      "Because our products are intended only for adults aged 18 or over, we ask you to confirm your age at checkout and we may ask for photo ID at handover or collection.",
    faqWhy:
      "Snus Village sells age-restricted products for adult customers only. You confirm that you are 18 or over at checkout, and we may ask for photo ID at handover or collection.",
    faqStore:
      "We store the checkout age confirmation and any limited record of an ID check at handover or collection. We do not store ID images.",
  };
}

function visitorCollectSentence(flags) {
  const hold = String(flags?.collectionHoldDays || "").trim();
  const holdText = hold
    ? ` Orders are held for collection for ${hold} day${hold === "1" ? "" : "s"}.`
    : " Orders are held for collection at Edgware Road.";
  return `Visiting London? Order online and collect in store at Edgware Road, 89 Edgware Road, W2 2HX. Bring photo ID; we check age (18+) at collection.${holdText} If you're taking products abroad, check the rules of your destination country.`;
}

function rewriteString(value, flags) {
  const copy = ageCopy(flags);
  return value
    .replace(/Age verification through Didit/g, copy.heading.replace(/^3\.\s/, ""))
    .replace(/We use Didit as our age verification provider\. You may be required to complete an age or identity verification check before we accept, process, dispatch or deliver your order\./g, copy.termsBody[0])
    .replace(/Didit may process personal information required to verify your age and identity\. Verification may involve date of birth checks, identity document checks, biometric or liveness checks, database checks, or other verification methods made available by Didit\./g, copy.termsBody[1] || copy.termsBody[0])
    .replace(/Age verification information required to verify age and identity through Didit, including verification result, identity document information, liveness or biometric check results, audit logs and compliance evidence where needed\./g, copy.privacyCollect)
    .replace(/To verify age and identity through Didit and prevent underage sales\./g, copy.privacyUse)
    .replace(/We use Didit to help confirm that customers are aged 18 or over\. Didit may process information directly as part of the verification flow and may have its own privacy information explaining how it handles personal data\./g, copy.privacyBody[0])
    .replace(/including Didit, SumUp/g, flags?.yotiEnabled ? "including Yoti, SumUp" : "including SumUp")
    .replace(/Didit is used for age verification and compliance checks\./g, copy.cookiesList)
    .replace(/We use Didit as our age verification provider\. When you use our website, Didit or related verification tools may use cookies, scripts, redirects, local storage or similar technologies to support age verification, security, fraud prevention, identity checks and compliance records\./g, copy.cookiesBody[0])
    .replace(/Age verification cookies: Didit age verification, identity checks, age assurance, compliance and anti-fraud controls\. Duration is determined by Didit and our compliance settings\./g, copy.cookiesTable)
    .replace(/Orders may not be prepared until age verification has been completed through Didit where required\./g, copy.shippingProcess)
    .replace(/Because our products are intended only for adults aged 18 or over, orders may be subject to online age verification through Didit and\/or checks at handover\./g, copy.shippingAge)
    .replace(/We may use Didit to confirm that customers are aged 18 or over before checkout or delivery\./g, copy.faqWhy)
    .replace(/Didit may process verification information directly as part of its verification flow\./g, copy.faqStore)
    .replace(/Didit/g, flags?.yotiEnabled ? "Yoti" : "the checkout age confirmation")
    .replace(/the checkout age confirmation/g, flags?.yotiEnabled ? "Yoti" : "the checkout age confirmation");
}

function rewriteLegalValue(value, flags) {
  if (typeof value === "string") return rewriteString(value, flags);
  if (Array.isArray(value)) return value.map((item) => rewriteLegalValue(item, flags));
  if (value && typeof value === "object") {
    const next = {};
    Object.keys(value).forEach((key) => {
      next[key] = rewriteLegalValue(value[key], flags);
    });
    if (/Age verification through /.test(String(next.heading || "")) && String(next.heading).startsWith("3.")) {
      next.heading = ageCopy(flags).heading;
      next.body = ageCopy(flags).termsBody;
    }
    if (/Age verification through /.test(String(next.heading || "")) && String(next.heading).startsWith("6.")) {
      next.heading = ageCopy(flags).privacyHeading;
      next.body = ageCopy(flags).privacyBody;
    }
    return next;
  }
  return value;
}

function shippingPolicyFor(flags) {
  const visitor = visitorCollectSentence(flags);
  const postal = Boolean(flags?.postalEnabled);
  const bahrain = Boolean(flags?.bahrainEnabled);
  const courier = String(flags?.bahrainCourierName || "").trim();
  const fee = flags?.bahrainShippingFee;
  const feeText =
    fee == null
      ? "The Bahrain shipping price is shown at checkout once it has been set."
      : `Bahrain shipping is £${Number(fee).toFixed(2)}.`;

  const sections = [
    {
      heading: "1. Overview",
      body: [
        "Snus Village is operated by X London Group Ltd. By placing an order, you agree to this Shipping Policy.",
        postal
          ? "Nicotine pouches can be posted to addresses in England, Scotland, Wales and Northern Ireland. Hand delivery within 2 miles of 89 Edgware Road and free Pay and Collect from Edgware Road remain available."
          : "We offer two ways to receive a UK order: Hand Delivery within 2 miles of our Edgware Road shop, and free Pay and Collect from Edgware Road only.",
        visitor,
      ],
    },
  ];

  if (postal) {
    sections.push({
      heading: "2. Royal Mail Tracked 48",
      body: [
        "Postal orders are sent by Royal Mail Tracked 48 from our Edgware Road shop. Royal Mail usually delivers 2 to 3 working days after dispatch. That timing is Royal Mail's estimate, not a guarantee.",
        "Postage is £5.99 per order. Postage is free when the order has 10 or more cans, including Siberia Red.",
        "Only nicotine pouches can be posted. Ignite vapes, kits and pods cannot be posted. If the cart contains an Ignite item, postal delivery is not offered. Those items are available for hand delivery or Pay and Collect in London.",
        "We post only within the UK, unless Bahrain delivery is switched on. We do not post to BFPO, the Channel Islands or the Isle of Man.",
      ],
    });
    sections.push({
      heading: "3. Age check on delivery",
      body: [
        "An adult aged 18 or over must show ID if asked at delivery. Parcels cannot be left in a safe place, with a neighbour, or at a locker.",
        "If Royal Mail's age check on delivery fails, the parcel is returned to us. We refund the goods and keep the postage.",
      ],
    });
  } else {
    sections.push({
      heading: "2. Hand Delivery",
      body: [
        "Hand Delivery is our own delivery service, carried out by the Snus Village team. It is available for addresses within 2 miles of Snus Village, 89 Edgware Road, London W2 2HX.",
        "Your postcode is checked at checkout. If your address is outside the 2-mile area, hand delivery will not be offered and you can choose Pay and Collect instead.",
      ],
    });
  }

  sections.push({
    heading: postal ? "4. Hand delivery and Pay and Collect" : "3. Pay and Collect",
    body: [
      "Hand delivery is £4.99 within 2 miles of 89 Edgware Road, London W2 2HX, and free on orders of 100 or more cans.",
      "Pay and Collect is free from Edgware Road only. International visitors can order online, pay, and collect from 89 Edgware Road, W2 2HX. Bring photo ID; we check age (18+) at collection.",
      visitor,
    ],
  });

  if (bahrain) {
    sections.push({
      heading: "Bahrain delivery",
      body: [
        "When Bahrain delivery is switched on, checkout can send eligible nicotine pouches to Bahrain.",
        "Bahrain orders can contain nicotine pouches only. Ignite vapes, kits and pods cannot be sent. Each pouch must have a confirmed strength of 20mg or less. Orders are limited to 20 cans.",
        feeText + (courier ? ` The courier is ${courier}.` : ""),
        "Bahrain customs duty, excise tax and VAT are charged by Bahrain Customs and paid by you on delivery.",
        "A Yoti age check is required before payment on a Bahrain order.",
      ],
    });
  }

  sections.push({
    heading: "Returns",
    body: [
      "Returns are accepted for unopened and sealed items only. The customer pays return postage unless the item is faulty or wrong. Send return requests to hello@snusvillage.com.",
    ],
  });

  return {
    title: "Shipping Policy",
    metaTitle: "Shipping Policy | Snus Village",
    description: bahrain
      ? "Hand delivery, Pay and Collect, UK postal delivery and Bahrain delivery for Snus Village orders."
      : postal
        ? "UK postal delivery for nicotine pouches, hand delivery within 2 miles of Edgware Road, and free Pay and Collect from Edgware Road."
        : "Hand delivery within 2 miles of Edgware Road, free Pay and Collect, and collection for visitors to London.",
    intro: bahrain
      ? "This Shipping Policy explains hand delivery, Pay and Collect, UK postal delivery and Bahrain delivery."
      : postal
        ? "This Shipping Policy explains Royal Mail Tracked 48 for nicotine pouches, hand delivery, Pay and Collect, charges and age checks."
        : "This Shipping Policy explains how Snus Village handles hand delivery, Pay and Collect, delivery charges, age checks and delivery-related issues.",
    sections,
  };
}

function deliveryPage(flags) {
  const policy = shippingPolicyFor(flags);
  return {
    title: "Delivery",
    intro: visitorCollectSentence(flags),
    sections: policy.sections,
  };
}

module.exports = {
  ageCopy,
  visitorCollectSentence,
  rewriteLegalValue,
  shippingPolicyFor,
  deliveryPage,
};
