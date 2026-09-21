import pool from "../config/database.js";


/* =========================================================
   VERIFY COMPANY MEMBER
========================================================= */

async function verifyCompanyMember(
  companyId,
  userId
) {
  const result = await pool.query(
    `
      SELECT id
      FROM company_members
      WHERE company_id = $1
        AND user_id = $2
      LIMIT 1
    `,
    [
      companyId,
      userId,
    ]
  );

  return result.rows[0] || null;
}


/* =========================================================
   VERIFY PROJECT
========================================================= */

async function verifyProject(
  projectId,
  companyId
) {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        project_code
      FROM projects
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [
      projectId,
      companyId,
    ]
  );

  return result.rows[0] || null;
}


/* =========================================================
   CREATE DOCUMENT
========================================================= */

export async function createDocument({
  companyId,
  projectId,
  uploadedBy,
  name,
  description,
  documentType,
  fileUrl,
  fileName,
  mimeType,
  fileSize,
  cloudinaryPublicId = null,
  cloudinaryResourceType = null,
}) {
  /* -------------------------------------------------------
     VALIDATE UPLOADING USER
  ------------------------------------------------------- */

  const companyMember =
    await verifyCompanyMember(
      companyId,
      uploadedBy
    );

  if (!companyMember) {
    const error =
      new Error(
        "You are not a member of this company."
      );

    error.statusCode = 403;

    throw error;
  }


  /* -------------------------------------------------------
     VALIDATE PROJECT
  ------------------------------------------------------- */

  if (projectId) {
    const project =
      await verifyProject(
        projectId,
        companyId
      );

    if (!project) {
      const error =
        new Error(
          "Project not found."
        );

      error.statusCode = 404;

      throw error;
    }
  }


  /* -------------------------------------------------------
     NORMALIZE VALUES
  ------------------------------------------------------- */

  const normalizedName =
    String(name || "").trim();

  const normalizedFileName =
    String(fileName || "").trim();

  const normalizedFileUrl =
    String(fileUrl || "").trim();

  const normalizedDescription =
    description !== undefined &&
    description !== null
      ? String(description).trim() || null
      : null;

  const normalizedDocumentType =
    String(
      documentType || "other"
    ).trim();

  const normalizedMimeType =
    mimeType !== undefined &&
    mimeType !== null &&
    String(mimeType).trim()
      ? String(mimeType).trim()
      : null;

  const normalizedCloudinaryPublicId =
    cloudinaryPublicId !== undefined &&
    cloudinaryPublicId !== null &&
    String(cloudinaryPublicId).trim()
      ? String(cloudinaryPublicId).trim()
      : null;

  const normalizedCloudinaryResourceType =
    cloudinaryResourceType !== undefined &&
    cloudinaryResourceType !== null &&
    String(cloudinaryResourceType).trim()
      ? String(cloudinaryResourceType).trim()
      : null;


  /* -------------------------------------------------------
     VALIDATE REQUIRED VALUES
  ------------------------------------------------------- */

  if (!normalizedName) {
    const error =
      new Error(
        "Document name is required."
      );

    error.statusCode = 400;

    throw error;
  }

  if (!normalizedFileUrl) {
    const error =
      new Error(
        "File URL is required."
      );

    error.statusCode = 400;

    throw error;
  }

  if (!normalizedFileName) {
    const error =
      new Error(
        "File name is required."
      );

    error.statusCode = 400;

    throw error;
  }


  /* -------------------------------------------------------
     VALIDATE FILE SIZE
  ------------------------------------------------------- */

  let normalizedFileSize = null;

  if (
    fileSize !== undefined &&
    fileSize !== null &&
    fileSize !== ""
  ) {
    const parsedFileSize =
      Number(fileSize);

    if (
      !Number.isInteger(
        parsedFileSize
      ) ||
      parsedFileSize < 0
    ) {
      const error =
        new Error(
          "File size must be a valid non-negative integer."
        );

      error.statusCode = 400;

      throw error;
    }

    normalizedFileSize =
      parsedFileSize;
  }


  /* -------------------------------------------------------
     INSERT
  ------------------------------------------------------- */

  const result =
    await pool.query(
      `
        INSERT INTO documents (
          company_id,
          project_id,
          uploaded_by,
          name,
          description,
          document_type,
          file_url,
          file_name,
          mime_type,
          file_size,
          cloudinary_public_id,
          cloudinary_resource_type
        )

        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7,
          $8,
          $9,
          $10,
          $11,
          $12
        )

        RETURNING
          id,
          company_id,
          project_id,
          uploaded_by,
          name,
          description,
          document_type,
          file_url,
          file_name,
          mime_type,
          file_size,
          cloudinary_public_id,
          cloudinary_resource_type,
          version,
          created_at,
          updated_at
      `,
      [
        companyId,
        projectId || null,
        uploadedBy,
        normalizedName,
        normalizedDescription,
        normalizedDocumentType,
        normalizedFileUrl,
        normalizedFileName,
        normalizedMimeType,
        normalizedFileSize,
        normalizedCloudinaryPublicId,
        normalizedCloudinaryResourceType,
      ]
    );


  return result.rows[0];
}


/* =========================================================
   GET COMPANY DOCUMENTS
========================================================= */

export async function getCompanyDocuments(
  companyId
) {
  const result =
    await pool.query(
      `
        SELECT
          d.id,
          d.company_id,
          d.project_id,
          d.uploaded_by,
          d.name,
          d.description,
          d.document_type,
          d.file_url,
          d.file_name,
          d.mime_type,
          d.file_size,
          d.cloudinary_public_id,
          d.cloudinary_resource_type,
          d.version,
          d.created_at,
          d.updated_at,

          u.first_name AS uploader_first_name,
          u.last_name AS uploader_last_name,
          u.email AS uploader_email,

          p.name AS project_name,
          p.project_code

        FROM documents d

        INNER JOIN users u
          ON u.id = d.uploaded_by

        LEFT JOIN projects p
          ON p.id = d.project_id

        WHERE d.company_id = $1

        ORDER BY
          d.created_at DESC
      `,
      [
        companyId,
      ]
    );


  return result.rows;
}


/* =========================================================
   GET PROJECT DOCUMENTS
========================================================= */

export async function getProjectDocuments(
  projectId,
  companyId
) {
  /* -------------------------------------------------------
     VERIFY PROJECT
  ------------------------------------------------------- */

  const project =
    await verifyProject(
      projectId,
      companyId
    );

  if (!project) {
    const error =
      new Error(
        "Project not found."
      );

    error.statusCode = 404;

    throw error;
  }


  /* -------------------------------------------------------
     GET DOCUMENTS
  ------------------------------------------------------- */

  const result =
    await pool.query(
      `
        SELECT
          d.id,
          d.company_id,
          d.project_id,
          d.uploaded_by,
          d.name,
          d.description,
          d.document_type,
          d.file_url,
          d.file_name,
          d.mime_type,
          d.file_size,
          d.cloudinary_public_id,
          d.cloudinary_resource_type,
          d.version,
          d.created_at,
          d.updated_at,

          u.first_name AS uploader_first_name,
          u.last_name AS uploader_last_name,
          u.email AS uploader_email,

          p.name AS project_name,
          p.project_code

        FROM documents d

        INNER JOIN users u
          ON u.id = d.uploaded_by

        INNER JOIN projects p
          ON p.id = d.project_id

        WHERE d.project_id = $1
          AND d.company_id = $2

        ORDER BY
          d.created_at DESC
      `,
      [
        projectId,
        companyId,
      ]
    );


  return result.rows;
}


/* =========================================================
   GET DOCUMENT BY ID
========================================================= */

export async function getDocumentById(
  documentId,
  companyId
) {
  const result =
    await pool.query(
      `
        SELECT
          d.id,
          d.company_id,
          d.project_id,
          d.uploaded_by,
          d.name,
          d.description,
          d.document_type,
          d.file_url,
          d.file_name,
          d.mime_type,
          d.file_size,
          d.cloudinary_public_id,
          d.cloudinary_resource_type,
          d.version,
          d.created_at,
          d.updated_at,

          u.first_name AS uploader_first_name,
          u.last_name AS uploader_last_name,
          u.email AS uploader_email,

          p.name AS project_name,
          p.project_code

        FROM documents d

        INNER JOIN users u
          ON u.id = d.uploaded_by

        LEFT JOIN projects p
          ON p.id = d.project_id

        WHERE d.id = $1
          AND d.company_id = $2

        LIMIT 1
      `,
      [
        documentId,
        companyId,
      ]
    );


  if (!result.rows[0]) {
    const error =
      new Error(
        "Document not found."
      );

    error.statusCode = 404;

    throw error;
  }


  return result.rows[0];
}


/* =========================================================
   UPDATE DOCUMENT
========================================================= */

export async function updateDocument(
  documentId,
  companyId,
  updates
) {
  const allowedFields = {
    name:
      "name",

    description:
      "description",

    documentType:
      "document_type",

    fileUrl:
      "file_url",

    fileName:
      "file_name",

    mimeType:
      "mime_type",

    fileSize:
      "file_size",

    cloudinaryPublicId:
      "cloudinary_public_id",

    cloudinaryResourceType:
      "cloudinary_resource_type",
  };


  const fields = [];
  const values = [];

  let parameterIndex = 1;

  let fileChanged = false;


  /* -------------------------------------------------------
     PROCESS UPDATES
  ------------------------------------------------------- */

  for (
    const [key, value]
    of Object.entries(
      updates || {}
    )
  ) {
    if (
      !allowedFields[key] ||
      value === undefined
    ) {
      continue;
    }


    let normalizedValue =
      value;


    /* -----------------------------------------------------
       NAME
    ----------------------------------------------------- */

    if (key === "name") {
      normalizedValue =
        String(value).trim();

      if (!normalizedValue) {
        const error =
          new Error(
            "Document name cannot be empty."
          );

        error.statusCode = 400;

        throw error;
      }
    }


    /* -----------------------------------------------------
       DESCRIPTION
    ----------------------------------------------------- */

    if (key === "description") {
      normalizedValue =
        value === null
          ? null
          : String(value).trim() ||
            null;
    }


    /* -----------------------------------------------------
       FILE URL
    ----------------------------------------------------- */

    if (key === "fileUrl") {
      normalizedValue =
        String(value).trim();

      if (!normalizedValue) {
        const error =
          new Error(
            "File URL cannot be empty."
          );

        error.statusCode = 400;

        throw error;
      }

      fileChanged = true;
    }


    /* -----------------------------------------------------
       FILE NAME
    ----------------------------------------------------- */

    if (key === "fileName") {
      normalizedValue =
        String(value).trim();

      if (!normalizedValue) {
        const error =
          new Error(
            "File name cannot be empty."
          );

        error.statusCode = 400;

        throw error;
      }

      fileChanged = true;
    }


    /* -----------------------------------------------------
       MIME TYPE
    ----------------------------------------------------- */

    if (key === "mimeType") {
      normalizedValue =
        value === null
          ? null
          : String(value).trim() ||
            null;

      fileChanged = true;
    }


    /* -----------------------------------------------------
       FILE SIZE
    ----------------------------------------------------- */

    if (key === "fileSize") {
      if (
        value === null ||
        value === ""
      ) {
        normalizedValue = null;
      } else {
        const parsedFileSize =
          Number(value);

        if (
          !Number.isInteger(
            parsedFileSize
          ) ||
          parsedFileSize < 0
        ) {
          const error =
            new Error(
              "File size must be a valid non-negative integer."
            );

          error.statusCode = 400;

          throw error;
        }

        normalizedValue =
          parsedFileSize;
      }

      fileChanged = true;
    }


    /* -----------------------------------------------------
       CLOUDINARY PUBLIC ID
       CLOUDINARY RESOURCE TYPE
    ----------------------------------------------------- */

    if (
      key ===
        "cloudinaryPublicId" ||
      key ===
        "cloudinaryResourceType"
    ) {
      normalizedValue =
        value === null
          ? null
          : String(value).trim() ||
            null;

      fileChanged = true;
    }


    fields.push(
      `${allowedFields[key]} = $${parameterIndex}`
    );

    values.push(
      normalizedValue
    );

    parameterIndex++;
  }


  /* -------------------------------------------------------
     NOTHING TO UPDATE
  ------------------------------------------------------- */

  if (fields.length === 0) {
    return getDocumentById(
      documentId,
      companyId
    );
  }


  /* -------------------------------------------------------
     VERSION
  ------------------------------------------------------- */

  if (fileChanged) {
    fields.push(
      "version = version + 1"
    );
  }


  fields.push(
    "updated_at = NOW()"
  );


  /* -------------------------------------------------------
     DOCUMENT ID
  ------------------------------------------------------- */

  values.push(
    documentId
  );

  const documentIdParameter =
    parameterIndex;

  parameterIndex++;


  /* -------------------------------------------------------
     COMPANY ID
  ------------------------------------------------------- */

  values.push(
    companyId
  );

  const companyIdParameter =
    parameterIndex;


  /* -------------------------------------------------------
     UPDATE
  ------------------------------------------------------- */

  const result =
    await pool.query(
      `
        UPDATE documents

        SET
          ${fields.join(",\n          ")}

        WHERE id =
          $${documentIdParameter}

          AND company_id =
          $${companyIdParameter}

        RETURNING
          id,
          company_id,
          project_id,
          uploaded_by,
          name,
          description,
          document_type,
          file_url,
          file_name,
          mime_type,
          file_size,
          cloudinary_public_id,
          cloudinary_resource_type,
          version,
          created_at,
          updated_at
      `,
      values
    );


  if (!result.rows[0]) {
    const error =
      new Error(
        "Document not found."
      );

    error.statusCode = 404;

    throw error;
  }


  return result.rows[0];
}


/* =========================================================
   DELETE DOCUMENT
========================================================= */

export async function deleteDocument(
  documentId,
  companyId
) {
  const result =
    await pool.query(
      `
        DELETE FROM documents

        WHERE id = $1
          AND company_id = $2

        RETURNING
          id,
          name,
          project_id,
          cloudinary_public_id,
          cloudinary_resource_type
      `,
      [
        documentId,
        companyId,
      ]
    );


  if (!result.rows[0]) {
    const error =
      new Error(
        "Document not found."
      );

    error.statusCode = 404;

    throw error;
  }


  return result.rows[0];
}