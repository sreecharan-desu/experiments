export function sanitizeEnv(value: string | undefined) {
  if (!value) return "";
  let v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1).trim();
  }
  return v;
}

function keyPrefix(value: string) {
  if (value.startsWith("rzp_live_")) return "rzp_live_";
  if (value.startsWith("rzp_test_")) return "rzp_test_";
  if (!value) return "missing";
  if (value.startsWith("[") && value.endsWith("]")) return "placeholder";
  return "invalid";
}

export function razorpayKeyMeta() {
  const keyId = sanitizeEnv(process.env.RAZORPAY_KEY_ID);
  const secret = sanitizeEnv(process.env.RAZORPAY_KEY_SECRET);
  const publicId = sanitizeEnv(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
  return {
    keyIdPrefix: keyPrefix(keyId),
    keyIdLength: keyId.length,
    secretLength: secret.length,
    publicKeyPrefix: keyPrefix(publicId),
    publicKeyLength: publicId.length,
  };
}

function serializeUnknown(error: unknown) {
  if (error instanceof Error) {
    return { name: error.name, message: error.message };
  }
  if (error && typeof error === "object") {
    const record = error as {
      statusCode?: number;
      error?: { code?: string; description?: string; reason?: string };
      message?: string;
    };
    return {
      name: "RazorpayError",
      message: record.error?.description || record.message || "unknown",
      statusCode: record.statusCode,
      code: record.error?.code,
      reason: record.error?.reason,
    };
  }
  return { name: "Unknown", message: String(error) };
}

export function logError(scope: string, error: unknown, extra?: Record<string, unknown>) {
  console.error(
    JSON.stringify({
      level: "error",
      scope,
      ...serializeUnknown(error),
      razorpay: razorpayKeyMeta(),
      ...extra,
    }),
  );
}

export function logInfo(scope: string, extra?: Record<string, unknown>) {
  console.info(JSON.stringify({ level: "info", scope, razorpay: razorpayKeyMeta(), ...extra }));
}
