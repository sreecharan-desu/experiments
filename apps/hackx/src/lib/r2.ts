import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { sanitizeEnv } from "@/lib/log";

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint: string;
};

let cached: S3Client | null = null;
let cachedKey = "";

export function r2Endpoint(accountId: string) {
  return (
    sanitizeEnv(process.env.R2_ENDPOINT) ||
    `https://${accountId}.r2.cloudflarestorage.com`
  );
}

export function readR2Config() {
  const endpointHint = sanitizeEnv(process.env.R2_ENDPOINT);
  let accountId = sanitizeEnv(process.env.R2_ACCOUNT_ID);
  if (!accountId && endpointHint) {
    try {
      accountId = new URL(endpointHint).hostname.split(".")[0] ?? "";
    } catch {
      accountId = "";
    }
  }
  const accessKeyId = sanitizeEnv(process.env.R2_ACCESS_KEY_ID);
  const secretAccessKey = sanitizeEnv(process.env.R2_SECRET_ACCESS_KEY);
  const bucket = sanitizeEnv(process.env.R2_BUCKET);
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    endpoint: r2Endpoint(accountId),
  } satisfies R2Config;
}

export function r2Client(config = readR2Config()) {
  if (!config) throw new Error("R2 is not configured");
  const key = `${config.endpoint}:${config.bucket}`;
  if (!cached || cachedKey !== key) {
    cached = new S3Client({
      region: "auto",
      endpoint: config.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    cachedKey = key;
  }
  return cached;
}

export async function presignPut(key: string, contentType: string, expiresIn = 60 * 60) {
  const config = readR2Config();
  if (!config) throw new Error("R2 is not configured");
  return getSignedUrl(
    r2Client(config),
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn },
  );
}

export async function presignGet(key: string, expiresIn = 15 * 60) {
  const config = readR2Config();
  if (!config) throw new Error("R2 is not configured");
  return getSignedUrl(
    r2Client(config),
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }),
    { expiresIn },
  );
}

export async function readObjectText(key: string) {
  const config = readR2Config();
  if (!config) throw new Error("R2 is not configured");
  const object = await r2Client(config).send(
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }),
  );
  return object.Body?.transformToString() ?? "";
}

export async function readObjectBytes(key: string) {
  const config = readR2Config();
  if (!config) throw new Error("R2 is not configured");
  const object = await r2Client(config).send(
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }),
  );
  const body = object.Body;
  if (!body) return null;
  const bytes = await body.transformToByteArray();
  return { bytes, contentType: object.ContentType ?? "application/octet-stream" };
}

export async function deletePrefix(prefix: string) {
  const config = readR2Config();
  if (!config) throw new Error("R2 is not configured");
  const client = r2Client(config);
  let token: string | undefined;
  do {
    const listed = await client.send(
      new ListObjectsV2Command({
        Bucket: config.bucket,
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    const keys = (listed.Contents ?? []).map((item) => item.Key).filter((key): key is string => Boolean(key));
    if (keys.length > 0) {
      await client.send(
        new DeleteObjectsCommand({
          Bucket: config.bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
        }),
      );
    }
    token = listed.IsTruncated ? listed.NextContinuationToken : undefined;
  } while (token);
}
/** Key the transcode worker watches so it only queries the db when a job was queued. */
export const WORKER_DOORBELL_KEY = "worker/doorbell";

export async function ringWorkerDoorbell() {
  const config = readR2Config();
  if (!config) return;
  await r2Client(config).send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: WORKER_DOORBELL_KEY,
      Body: String(Date.now()),
      ContentType: "text/plain",
    }),
  );
}
