const YOTI_API = "https://age.yoti.com/api/v1/sessions";

function yotiConfig() {
  return {
    apiKey: String(process.env.YOTI_API_KEY || "").trim(),
    sdkId: String(process.env.YOTI_SDK_ID || process.env.YOTI_CLIENT_SDK_ID || "").trim(),
  };
}

function yotiConfigured() {
  const config = yotiConfig();
  return Boolean(config.apiKey && config.sdkId);
}

function yotiHeaders() {
  const config = yotiConfig();
  return {
    Authorization: `Bearer ${config.apiKey}`,
    "Content-Type": "application/json",
    "Yoti-SDK-Id": config.sdkId,
  };
}

function normaliseName(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function namesMatch(leftFirst, leftLast, rightFirst, rightLast) {
  const left = normaliseName(`${leftFirst || ""} ${leftLast || ""}`);
  const right = normaliseName(`${rightFirst || ""} ${rightLast || ""}`);
  return Boolean(left && right && left === right);
}

// A passed check stays valid until an admin revokes it. There is no 90-day expiry.
function passStillValid(record) {
  return Boolean(record && record.status === "pass" && !record.revokedAt);
}

function extractVerifiedName(result, fallback = {}) {
  const claims = result?.claims || result?.identity || result?.user || {};
  const firstName = String(
    claims.given_name || claims.first_name || claims.firstName || fallback.firstName || ""
  ).trim();
  const lastName = String(
    claims.family_name || claims.last_name || claims.lastName || fallback.lastName || ""
  ).trim();
  return { firstName, lastName };
}

async function createYotiSession({ callbackUrl, cancelUrl, referenceId, issuingCountry }) {
  // TODO: Yoti document scan may not support GCC identity documents.
  // UK sessions keep the GBR preset. Bahrain sessions leave the issuing
  // country unset so a later owner decision can add a supported GCC preset.
  const docScan = {
    allowed: true,
    threshold: 18,
    authenticity: "AUTO",
    level: "PASSIVE",
  };
  if (issuingCountry) docScan.preset_issuing_country = issuingCountry;

  const response = await fetch(YOTI_API, {
    method: "POST",
    headers: yotiHeaders(),
    body: JSON.stringify({
      type: "OVER",
      ttl: 900,
      reference_id: referenceId,
      digital_id: { allowed: true, threshold: 18 },
      doc_scan: docScan,
      age_estimation: { allowed: false },
      callback: { auto: true, url: callbackUrl },
      cancel_url: cancelUrl,
      synchronous_checks: true,
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.id) {
    const error = new Error(data?.context || `Yoti session could not be created (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

async function getYotiResult(sessionId) {
  const response = await fetch(`${YOTI_API}/${encodeURIComponent(sessionId)}/result`, {
    headers: yotiHeaders(),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.context || `Yoti result could not be read (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function hostedUrl(sessionId) {
  const config = yotiConfig();
  return `https://age.yoti.com?sessionId=${encodeURIComponent(sessionId)}&sdkId=${encodeURIComponent(config.sdkId)}`;
}

function resultRecord(result, fallbackName = {}) {
  const passed = result?.status === "COMPLETE";
  const verified = extractVerifiedName(result, fallbackName);
  return {
    status: passed ? "pass" : "fail",
    method: String(result?.method || ""),
    sessionId: String(result?.id || ""),
    checkedAt: new Date(),
    verifiedFirstName: verified.firstName,
    verifiedLastName: verified.lastName,
    revokedAt: null,
  };
}

module.exports = {
  yotiConfigured,
  passStillValid,
  namesMatch,
  createYotiSession,
  getYotiResult,
  hostedUrl,
  resultRecord,
};
