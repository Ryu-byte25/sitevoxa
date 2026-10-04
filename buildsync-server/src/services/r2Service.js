
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";

import {
  getSignedUrl,
} from "@aws-sdk/s3-request-presigner";


/*
|--------------------------------------------------------------------------
| CLOUDFLARE R2 CONFIGURATION
|--------------------------------------------------------------------------
|
| All R2 credentials remain exclusively on the backend.
|
|--------------------------------------------------------------------------
*/

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET_NAME,
} = process.env;


/*
|--------------------------------------------------------------------------
| CONFIGURATION VALIDATION
|--------------------------------------------------------------------------
*/

const missingConfiguration = [
  ["R2_ACCOUNT_ID", R2_ACCOUNT_ID],
  ["R2_ACCESS_KEY_ID", R2_ACCESS_KEY_ID],
  ["R2_SECRET_ACCESS_KEY", R2_SECRET_ACCESS_KEY],
  ["R2_BUCKET_NAME", R2_BUCKET_NAME],
]
  .filter(
    ([, value]) =>
      !value ||
      !String(value).trim()
  )
  .map(
    ([name]) => name
  );


if (
  missingConfiguration.length > 0
) {
  const error =
    new Error(
      `Missing Cloudflare R2 environment variables: ${missingConfiguration.join(
        ", "
      )}`
    );

  error.statusCode = 500;

  throw error;
}


/*
|--------------------------------------------------------------------------
| R2 ENDPOINT
|--------------------------------------------------------------------------
*/

const R2_ENDPOINT =
  `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;


/*
|--------------------------------------------------------------------------
| R2 CLIENT
|--------------------------------------------------------------------------
|
| Cloudflare R2 implements the S3 API.
|
|--------------------------------------------------------------------------
*/

const r2Client =
  new S3Client({
    region: "auto",

    endpoint:
      R2_ENDPOINT,

    credentials: {
      accessKeyId:
        R2_ACCESS_KEY_ID,

      secretAccessKey:
        R2_SECRET_ACCESS_KEY,
    },
  });


/*
|--------------------------------------------------------------------------
| BUCKET
|--------------------------------------------------------------------------
*/

const R2_BUCKET =
  R2_BUCKET_NAME;


/*
|--------------------------------------------------------------------------
| NORMALIZE OBJECT KEY
|--------------------------------------------------------------------------
*/

function normalizeKey(
  key
) {
  if (
    !key ||
    typeof key !== "string"
  ) {
    const error =
      new Error(
        "R2 object key is required."
      );

    error.statusCode = 400;

    throw error;
  }

  return key
    .trim()
    .replace(/^\/+/, "");
}


/*
|--------------------------------------------------------------------------
| SANITIZE FILE NAME
|--------------------------------------------------------------------------
*/

function sanitizeFileName(
  fileName
) {
  const fallback =
    "document";

  if (!fileName) {
    return fallback;
  }

  const cleaned =
    String(fileName)
      .trim()
      .replace(/[\/\\]+/g, "-")
      .replace(/[\0<>:"|?*]+/g, "-")
      .replace(/\s+/g, " ");

  return (
    cleaned ||
    fallback
  );
}


/*
|--------------------------------------------------------------------------
| BUILD DOCUMENT STORAGE KEY
|--------------------------------------------------------------------------
|
| Project document:
|
| buildsync/
|   companyId/
|     projectId/
|       documentId/
|         filename
|
| Company-level document:
|
| buildsync/
|   companyId/
|     company-documents/
|       documentId/
|         filename
|
|--------------------------------------------------------------------------
*/

export function buildDocumentStorageKey({
  companyId,
  projectId,
  documentId,
  fileName,
}) {
  if (!companyId) {
    const error =
      new Error(
        "Company ID is required to create the R2 document key."
      );

    error.statusCode = 400;

    throw error;
  }

  if (!documentId) {
    const error =
      new Error(
        "Document ID is required to create the R2 document key."
      );

    error.statusCode = 400;

    throw error;
  }

  const safeCompanyId =
    String(companyId).trim();

  const safeProjectId =
    projectId
      ? String(projectId).trim()
      : "company-documents";

  const safeDocumentId =
    String(documentId).trim();

  const safeFileName =
    sanitizeFileName(
      fileName
    );

  return [
    "buildsync",
    safeCompanyId,
    safeProjectId,
    safeDocumentId,
    safeFileName,
  ].join("/");
}


/*
|--------------------------------------------------------------------------
| UPLOAD DOCUMENT TO R2
|--------------------------------------------------------------------------
*/

export async function uploadDocumentToR2(
  file,
  {
    companyId,
    projectId,
    documentId,
  } = {}
) {
  if (!file) {
    const error =
      new Error(
        "No document file was provided."
      );

    error.statusCode = 400;

    throw error;
  }

  if (!file.buffer) {
    const error =
      new Error(
        "Uploaded document data is unavailable."
      );

    error.statusCode = 400;

    throw error;
  }

  const key =
    buildDocumentStorageKey({
      companyId,
      projectId,
      documentId,
      fileName:
        file.originalname,
    });


  const command =
    new PutObjectCommand({
      Bucket:
        R2_BUCKET,

      Key:
        key,

      Body:
        file.buffer,

      ContentType:
        file.mimetype ||
        "application/octet-stream",

      ContentLength:
        file.size ||
        file.buffer.length,

      Metadata: {
        original_filename:
          file.originalname ||
          "",

        company_id:
          companyId
            ? String(companyId)
            : "",

        project_id:
          projectId
            ? String(projectId)
            : "",

        document_id:
          documentId
            ? String(documentId)
            : "",
      },
    });


  const result =
    await r2Client.send(
      command
    );


  return {
    bucket:
      R2_BUCKET,

    key,

    etag:
      result.ETag ||
      null,

    storageProvider:
      "cloudflare-r2",
  };
}


/*
|--------------------------------------------------------------------------
| GENERATE SIGNED DOCUMENT VIEW URL
|--------------------------------------------------------------------------
|
| R2 remains private.
|
| The generated URL provides temporary access to exactly one object.
|
| Default:
| 15 minutes.
|
|--------------------------------------------------------------------------
*/

export async function generateDocumentSignedUrl(
  key,
  {
    expiresIn = 900,
    responseContentType = null,
    responseContentDisposition = null,
  } = {}
) {
  const normalizedKey =
    normalizeKey(
      key
    );


  const parsedExpiresIn =
    Number(
      expiresIn
    );

  const safeExpiresIn =
    Math.min(
      Math.max(
        Number.isFinite(
          parsedExpiresIn
        )
          ? parsedExpiresIn
          : 900,
        1
      ),
      604800
    );


  const commandInput = {
    Bucket:
      R2_BUCKET,

    Key:
      normalizedKey,
  };


  if (
    responseContentType
  ) {
    commandInput.ResponseContentType =
      responseContentType;
  }


  if (
    responseContentDisposition
  ) {
    commandInput.ResponseContentDisposition =
      responseContentDisposition;
  }


  const command =
    new GetObjectCommand(
      commandInput
    );


  const url =
    await getSignedUrl(
      r2Client,
      command,
      {
        expiresIn:
          safeExpiresIn,
      }
    );


  return {
    url,

    expiresAt:
      new Date(
        Date.now() +
          safeExpiresIn * 1000
      ).toISOString(),

    expiresIn:
      safeExpiresIn,
  };
}


/*
|--------------------------------------------------------------------------
| DELETE DOCUMENT FROM R2
|--------------------------------------------------------------------------
*/

export async function deleteDocumentFromR2(
  key
) {
  const normalizedKey =
    normalizeKey(
      key
    );


  const command =
    new DeleteObjectCommand({
      Bucket:
        R2_BUCKET,

      Key:
        normalizedKey,
    });


  return await r2Client.send(
    command
  );
}


/*
|--------------------------------------------------------------------------
| CHECK R2 BUCKET CONNECTION
|--------------------------------------------------------------------------
|
| Used for backend diagnostics.
|
|--------------------------------------------------------------------------
*/

export async function checkR2Connection() {
  const command =
    new HeadBucketCommand({
      Bucket:
        R2_BUCKET,
    });


  await r2Client.send(
    command
  );


  return {
    connected: true,

    bucket:
      R2_BUCKET,

    provider:
      "cloudflare-r2",
  };
}


export function buildProjectImageStorageKey({ companyId, projectId, fileName }) {
  if (!companyId || !projectId) { const error=new Error("Company ID and project ID are required for project images."); error.statusCode=400; throw error; }
  return ["sitevoxa",String(companyId).trim(),"projects",String(projectId).trim(),"finished-product",sanitizeFileName(fileName||"finished-project-image")].join("/");
}
export async function uploadProjectImageToR2(file,{companyId,projectId}={}){
  if(!file?.buffer){const error=new Error("No project image was provided.");error.statusCode=400;throw error;}
  const key=buildProjectImageStorageKey({companyId,projectId,fileName:file.originalname});
  const result=await r2Client.send(new PutObjectCommand({Bucket:R2_BUCKET,Key:key,Body:file.buffer,ContentType:file.mimetype||"image/jpeg",ContentLength:file.size||file.buffer.length,Metadata:{company_id:String(companyId),project_id:String(projectId),purpose:"finished-product"}}));
  return {key,etag:result.ETag||null,storageProvider:"cloudflare-r2"};
}

/*
|--------------------------------------------------------------------------
| EXPORTS
|--------------------------------------------------------------------------
*/

export {
  r2Client,
  R2_BUCKET,
  R2_ENDPOINT,
};
