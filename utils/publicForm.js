// Public form values must be plain strings before they reach Mongo.
// express.urlencoded({ extended: true }) turns email[$gt]= into
// { email: { $gt: "" } }, and a query built from that object is operator
// injection. Objects are rejected here instead of being cast with String(),
// which would turn them into the text "[object Object]".

function asText(value, max) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120;
}

// UK national numbers: 01/02/03/07/08, written as 0… or +44… or 0044…
function isUkPhone(value) {
  const compact = String(value || "").replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(compact)) return false;

  let national = compact;
  if (national.startsWith("+44")) national = "0" + national.slice(3);
  else if (national.startsWith("0044")) national = "0" + national.slice(4);

  return /^0(?:1\d{8,9}|2\d{9}|3\d{9}|7\d{9}|8\d{9})$/.test(national);
}

function isHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (err) {
    return false;
  }
}

// Bots fill hidden fields. A non-string value is treated the same way,
// because that is how an operator payload arrives.
function honeypotTripped(body, field = "company_url") {
  if (!body || typeof body !== "object") return false;
  if (!Object.prototype.hasOwnProperty.call(body, field)) return false;
  const raw = body[field];
  if (typeof raw !== "string") return true;
  return raw.trim() !== "";
}

module.exports = {
  asText,
  isEmail,
  isUkPhone,
  isHttpUrl,
  honeypotTripped,
};
