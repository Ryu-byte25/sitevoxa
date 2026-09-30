import crypto from "crypto";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    const error = new Error("Cloudflare R2 is not configured for message uploads.");
    error.statusCode = 500;
    throw error;
  }

  return {
    bucket,
    client: new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    }),
  };
}

function safeName(name = "attachment") {
  return String(name)
    .trim()
    .replace(/[\\/\0<>:"|?*]+/g, "-")
    .replace(/\s+/g, " ") || "attachment";
}

export async function uploadMessageMedia(file, { companyId, conversationId, userId }) {
  if (!file?.buffer) {
    const error = new Error("No message attachment was provided.");
    error.statusCode = 400;
    throw error;
  }

  const { bucket, client } = config();
  const id = crypto.randomUUID();
  const name = safeName(file.originalname);
  const key = `sitevoxa/${companyId}/messages/${conversationId}/${id}/${name}`;

  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype || "application/octet-stream",
    ContentLength: file.size || file.buffer.length,
    Metadata: {
      company_id: String(companyId),
      conversation_id: String(conversationId),
      uploaded_by: String(userId),
      original_filename: name,
    },
  }));

  return {
    key,
    name,
    type: file.mimetype || "application/octet-stream",
    size: file.size || file.buffer.length,
  };
}

export async function getMessageMediaUrl(key, expiresIn = 3600) {
  const { bucket, client } = config();
  const url = await getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: String(key).replace(/^\/+/, "") }),
    { expiresIn: Math.min(Math.max(Number(expiresIn) || 3600, 60), 86400) }
  );
  return url;
}
