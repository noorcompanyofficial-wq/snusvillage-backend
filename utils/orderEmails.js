const transporter = require("../config/mailer");

function getEmailTransporter() {
  const mailConfig = transporter.snusMailConfig || {};

  if (!mailConfig.hasEmailUser || !mailConfig.hasEmailPass) {
    return null;
  }

  return transporter;
}

function getFromAddress(label = "Snus Village") {
  const mailConfig = transporter.snusMailConfig || {};
  const fromEmail = mailConfig.emailFrom || mailConfig.emailUser || process.env.EMAIL_USER;

  return `"${label}" <${fromEmail}>`;
}

function formatMoney(value) {
  return `£${Number(value || 0).toFixed(2)}`;
}

function getAdminEmails() {
  const raw =
    process.env.ADMIN_ORDER_EMAILS ||
    process.env.USER_EMAIL ||
    process.env.EMAIL_USER ||
    "";

  return raw
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

function getOrderNumber(order) {
  return order._id.toString().slice(-6).toUpperCase();
}

function isClickCollect(order) {
  return order.fulfilment?.method === "click_collect";
}

function getDeliveryServiceText(order) {
  if (isClickCollect(order)) return "Pay and Collect — Edgware Road";
  return order.fulfilment?.deliveryServiceLabel || "Hand Delivery (within 2 miles of Edgware Road)";
}

function buildItemsText(order) {
  return order.items
    .map((item) => {
      return `- ${item.name} x ${item.quantity} = ${formatMoney(item.price * item.quantity)}`;
    })
    .join("\n");
}

function buildDeliveryText(order) {
  if (isClickCollect(order)) {
    return `
Fulfilment:
PAY AND COLLECT — EDGWARE ROAD

Collection branch:
Edgware Road

Collection address:
${order.fulfilment?.collectionAddress || order.delivery?.address || "SNUS VILLAGE, EDGWARE ROAD, TYBURNIA, London, W2 2HX"}

Collection note:
This is a Pay and Collect order from our Edgware Road shop. Please bring your order confirmation and valid ID when collecting.
`.trim();
  }

  return `
Delivery:
Service: ${getDeliveryServiceText(order)}
${order.delivery?.address || ""}
${order.delivery?.city || ""}
${order.delivery?.postcode || ""}
${order.delivery?.country || ""}
`.trim();
}

async function sendCustomerOrderEmail(order) {
  const transporter = getEmailTransporter();

  if (!transporter || !order.customer?.email) {
    return { ok: false, skipped: true, message: "Email credentials or customer email missing" };
  }

  const orderNumber = getOrderNumber(order);
  const clickCollect = isClickCollect(order);

  const intro = clickCollect
    ? `Thank you for your order with Snus Village. Your Pay and Collect order for our Edgware Road shop has been confirmed.`
    : `Thank you for your order with Snus Village. Your hand delivery order has been confirmed. We deliver by hand within 2 miles of Edgware Road.`;

  const edgwareAddress =
    order.fulfilment?.collectionAddress ||
    order.delivery?.address ||
    "SNUS VILLAGE, EDGWARE ROAD, TYBURNIA, London, W2 2HX";

  const fulfilmentMessage = clickCollect
    ? `
Collection details:
Your order is being prepared for collection at Edgware Road — ${edgwareAddress}.

Please bring your order confirmation and valid ID when collecting. Products are age restricted and collection is for customers aged 18+ only.
`.trim()
    : `
Hand delivery details:
We deliver by hand within 2 miles of Edgware Road. We will contact you to arrange the drop-off.
`.trim();

  const text = `
Hi ${order.customer.firstName || "Customer"},

${intro}

Order #${orderNumber}

Items:
${buildItemsText(order)}

Subtotal: ${formatMoney(order.subtotal)}
Shipping: ${formatMoney(order.shipping)}
Delivery service: ${getDeliveryServiceText(order)}
Total: ${formatMoney(order.total)}

Payment status: ${order.paymentStatus}
Order status: ${order.orderStatus}

${fulfilmentMessage}

${buildDeliveryText(order)}

Snus Village
`.trim();

  const adminEmails = getAdminEmails();

  await transporter.sendMail({
    from: getFromAddress("Snus Village"),
    replyTo: process.env.EMAIL_REPLY_TO || transporter.snusMailConfig?.emailFrom,
    to: order.customer.email,
    bcc: adminEmails.length ? adminEmails.join(",") : undefined,
    subject: clickCollect
      ? `Pay and Collect — Edgware Road #${orderNumber}`
      : `Snus Village hand delivery order #${orderNumber}`,
    text,
  });

  return { ok: true };
}

async function sendAdminOrderEmail(order) {
  const transporter = getEmailTransporter();

  const adminEmails = getAdminEmails();

  if (!transporter || !adminEmails.length) {
    return { ok: false, skipped: true, message: "Email credentials or admin email missing" };
  }

  const orderNumber = getOrderNumber(order);
  const clickCollect = isClickCollect(order);

  const adminWarning = clickCollect
    ? `
IMPORTANT:
PAY AND COLLECT — EDGWARE ROAD ONLY.
DO NOT SEND OUT FOR DELIVERY.
CUSTOMER COLLECTS FROM EDGWARE ROAD.
`.trim()
    : `
Hand delivery order.
Deliver by hand within 2 miles of Edgware Road (W2 2HX).
`.trim();

  const text = `
New B2C order received.

${adminWarning}

Order #${orderNumber}

Customer:
${order.customer?.firstName || ""} ${order.customer?.lastName || ""}
${order.customer?.email || ""}
${order.customer?.phone || ""}

${buildDeliveryText(order)}

Items:
${buildItemsText(order)}

Subtotal: ${formatMoney(order.subtotal)}
Shipping: ${formatMoney(order.shipping)}
Delivery service: ${getDeliveryServiceText(order)}
Total: ${formatMoney(order.total)}

Payment status: ${order.paymentStatus}
Order status: ${order.orderStatus}

SumUp:
Status: ${order.sumup?.status || "N/A"}
Checkout ID: ${order.sumup?.checkoutId || "N/A"}
Reference: ${order.sumup?.checkoutReference || "N/A"}
Paid at: ${order.sumup?.paidAt ? new Date(order.sumup.paidAt).toLocaleString("en-GB") : "N/A"}
`.trim();

  await transporter.sendMail({
    from: getFromAddress("Snus Village Website"),
    replyTo: process.env.EMAIL_REPLY_TO || transporter.snusMailConfig?.emailFrom,
    to: adminEmails.join(","),
    subject: clickCollect
      ? `PAY AND COLLECT — Edgware Road #${orderNumber}`
      : `New hand delivery order #${orderNumber}`,
    text,
  });

  return { ok: true };
}

async function sendCustomerShippingEmail(order) {
  const transporter = getEmailTransporter();

  if (!transporter || !order.customer?.email) {
    return { ok: false, skipped: true, message: "Email credentials or customer email missing" };
  }

  const orderNumber = getOrderNumber(order);
  const clickCollect = isClickCollect(order);
  const updateText = clickCollect
    ? "Your Pay and Collect order is ready at our Edgware Road shop. Please bring your order confirmation and valid ID."
    : "Your hand delivery is being arranged. We deliver within 2 miles of Edgware Road and will contact you to confirm the drop-off.";

  const text = `
Hi ${order.customer.firstName || "Customer"},

${updateText}

Order #${orderNumber}

Delivery service: ${getDeliveryServiceText(order)}

Delivery address:
${order.delivery?.address || ""}
${order.delivery?.city || ""}
${order.delivery?.postcode || ""}
${order.delivery?.country || ""}

Items:
${buildItemsText(order)}

Thank you for shopping with Snus Village.
`.trim();

  await transporter.sendMail({
    from: getFromAddress("Snus Village"),
    replyTo: process.env.EMAIL_REPLY_TO || transporter.snusMailConfig?.emailFrom,
    to: order.customer.email,
    subject: clickCollect
      ? `Your Edgware Road order is ready #${orderNumber}`
      : `Your Snus Village hand delivery #${orderNumber}`,
    text,
  });

  return { ok: true };
}

async function sendAbandonedCheckoutEmail(order, unsubscribeUrl, cartUrl) {
  const transporter = getEmailTransporter();

  if (!transporter || !order?.customer?.email) {
    return { ok: false, skipped: true, message: "Email credentials or customer email missing" };
  }

  const orderNumber = getOrderNumber(order);
  const checkoutUrl = cartUrl || `${String(process.env.APP_URL || process.env.BASE_URL || "https://www.snusvillage.com").replace(/\/$/, "")}/cart`;
  const text = `
Hi ${order.customer.firstName || "Customer"},

You started a Snus Village order and have not completed payment.

Order #${orderNumber}
Total: ${formatMoney(order.total)}

Items:
${buildItemsText(order)}

You can return to this basket here:
${checkoutUrl}

This is a one-time reminder about an unpaid order. If you already paid, you can ignore this email.

If you do not want this reminder, opt out here:
${unsubscribeUrl}

Snus Village
89 Edgware Road, London, W2 2HX
18+ only.
`.trim();

  await transporter.sendMail({
    from: getFromAddress("Snus Village"),
    replyTo: process.env.EMAIL_REPLY_TO || transporter.snusMailConfig?.emailFrom,
    to: order.customer.email,
    subject: `Your Snus Village order #${orderNumber} is still unpaid`,
    text,
  });

  return { ok: true };
}

async function sendPostalDispatchEmail(order) {
  const transporter = getEmailTransporter();
  if (!transporter || !order?.customer?.email) {
    return { ok: false, message: "Email is not configured" };
  }
  const tracking = String(order.postal?.trackingNumber || "").trim();
  const trackingUrl = `https://www.royalmail.com/track-your-item#/tracking-results/${encodeURIComponent(tracking)}`;
  await transporter.sendMail({
    from: getFromAddress("Snus Village"),
    to: order.customer.email,
    subject: `Your Snus Village order #${getOrderNumber(order)} has been dispatched`,
    text: `Your order has been dispatched with Royal Mail Tracked 48.\n\nTracking number: ${tracking}\nTrack your parcel: ${trackingUrl}\n\nAn adult aged 18 or over must show ID if asked at delivery.\n\nSnus Village\n18+ only.`,
  });
  return { ok: true };
}

async function sendOrderEmails(order) {
  const results = {
    customer: null,
    admin: null,
  };

  try {
    results.customer = await sendCustomerOrderEmail(order);
  } catch (err) {
    results.customer = { ok: false, message: err.message };
  }

  try {
    results.admin = await sendAdminOrderEmail(order);
  } catch (err) {
    results.admin = { ok: false, message: err.message };
  }

  return results;
}

module.exports = {
  sendCustomerOrderEmail,
  sendAdminOrderEmail,
  sendCustomerShippingEmail,
  sendAbandonedCheckoutEmail,
  sendOrderEmails,
  sendPostalDispatchEmail,
};
