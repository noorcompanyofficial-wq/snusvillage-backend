const { YOTI_PASS_DAYS } = require("./deliveryFlags");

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

function passStillValid(record) {
  if (!record || record.status !== "pass" || !record.checkedAt) return false;
  const ageMs = Date.now() - new Date(record.checkedAt).getTime();
  return ageMs >= 0 && ageMs <= YOTI_PASS_DAYS * 24 * 60 * 60 * 1000;
}

async function createYotiSession({ callbackUrl, cancelUrl, referenceId }) {
  const response = await fetch(YOTI_API, {
    method: "POST",
    headers: yotiHeaders(),
    body: JSON.stringify({
      type: "OVER",
      ttl: 900,
      reference_id: referenceId,
      digital_id: { allowed: true, threshold: 18 },
      doc_scan: {
        allowed: true,
        threshold: 18,
        authenticity: "AUTO",
        level: "PASSIVE",
        preset_issuing_country: "GBR",
      },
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

function resultRecord(result) {
  const passed = result?.status === "COMPLETE";
  return {
    status: passed ? "pass" : "fail",
    method: String(result?.method || ""),
    sessionId: String(result?.id || ""),
    checkedAt: new Date(),
  };
}

module.exports = {
  yotiConfigured,
  passStillValid,
  createYotiSession,
  getYotiResult,
  hostedUrl,
  resultRecord,
};
