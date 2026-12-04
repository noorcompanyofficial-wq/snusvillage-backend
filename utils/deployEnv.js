function envFlag(name) {
  return String(process.env[name] || "").trim().toLowerCase() === "true";
}

function httpsUrlConfigured() {
  return [process.env.APP_URL, process.env.BASE_URL, process.env.RENDER_EXTERNAL_URL].some((value) =>
    String(value || "")
      .trim()
      .toLowerCase()
      .startsWith("https://")
  );
}

function isRender() {
  return envFlag("RENDER");
}

// Render's live service does not set NODE_ENV=production (it may be unset or
// left as development). RENDER=true always means the https Render proxy, so
// cookies are Secure and Express trusts that proxy. Local http dev stays
// insecure: NODE_ENV=development/test, or no Render flag and an http APP_URL.
function isSecureDeployment() {
  if (isRender()) return true;
  if (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") {
    return false;
  }

  return process.env.NODE_ENV === "production" || httpsUrlConfigured();
}

module.exports = {
  isRender,
  isSecureDeployment,
  httpsUrlConfigured,
};
