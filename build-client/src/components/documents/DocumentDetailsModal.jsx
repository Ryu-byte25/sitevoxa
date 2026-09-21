import {
  CalendarDays,
  Download,
  Eye,
  FileArchive,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  HardDrive,
  Loader2,
  Pencil,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  fetchAuthenticatedDocument,
} from "@/services/documentService";

/*
|--------------------------------------------------------------------------
| FRONTEND — DocumentDetailsModal.jsx
|--------------------------------------------------------------------------
|
| SiteVoxa Document Details Modal
|
| Storage architecture:
|
| Browser
|   ↓
| SiteVoxa authenticated API
|   ↓
| PostgreSQL authorization
|   ↓
| temporary Cloudflare R2 signed URL
|   ↓
| browser retrieves private document
|
|--------------------------------------------------------------------------
*/

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function getDocumentType(document) {
  return String(
    document?.document_type ||
      document?.documentType ||
      "other"
  )
    .trim()
    .toLowerCase();
}

function getDocumentName(document) {
  return (
    document?.name ||
    document?.file_name ||
    document?.fileName ||
    "Unnamed document"
  );
}

function getFileName(document) {
  return (
    document?.file_name ||
    document?.fileName ||
    getDocumentName(document)
  );
}

function getProjectName(document) {
  return (
    document?.project_name ||
    document?.projectName ||
    "Company Document"
  );
}

function getUploaderName(document) {
  const name = [
    document?.uploader_first_name,
    document?.uploader_last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    name ||
    document?.uploader_email ||
    "Unknown user"
  );
}

function getFileExtension(document) {
  const fileName = getFileName(document);

  const parts = fileName.split(".");

  if (parts.length < 2) {
    return "";
  }

  return parts[parts.length - 1].toUpperCase();
}

function formatDocumentType(document) {
  return getDocumentType(document)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

function formatFileSize(value) {
  const size = Number(value);

  if (
    !Number.isFinite(size) ||
    size < 0
  ) {
    return "Unknown size";
  }

  if (size === 0) {
    return "0 B";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
    "TB",
  ];

  const index = Math.min(
    Math.floor(
      Math.log(size) /
        Math.log(1024)
    ),
    units.length - 1
  );

  const formatted =
    size /
    Math.pow(1024, index);

  return `${formatted.toFixed(
    formatted >= 10 ||
      index === 0
      ? 0
      : 1
  )} ${units[index]}`;
}

function formatDate(
  value,
  includeTime = false
) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "—";
  }

  if (!includeTime) {
    return date.toLocaleDateString(
      "en-NG",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  }

  return date.toLocaleString(
    "en-NG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function getFileIcon(document) {
  const type =
    getDocumentType(document);

  if (
    type.includes("image") ||
    type === "photo" ||
    type === "drawing"
  ) {
    return FileImage;
  }

  if (
    type.includes("spreadsheet") ||
    type.includes("excel") ||
    type === "budget"
  ) {
    return FileSpreadsheet;
  }

  if (
    type.includes("archive") ||
    type.includes("zip")
  ) {
    return FileArchive;
  }

  if (
    type.includes("video") ||
    type.includes("media")
  ) {
    return FileVideo;
  }

  if (
    type.includes("code") ||
    type.includes("json")
  ) {
    return FileCode2;
  }

  return FileText;
}

function getFileIconClasses(document) {
  const type =
    getDocumentType(document);

  if (
    type.includes("image") ||
    type === "photo" ||
    type === "drawing"
  ) {
    return "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400";
  }

  if (
    type.includes("spreadsheet") ||
    type.includes("excel") ||
    type === "budget"
  ) {
    return "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400";
  }

  if (
    type.includes("archive") ||
    type.includes("zip")
  ) {
    return "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400";
  }

  if (
    type.includes("video") ||
    type.includes("media")
  ) {
    return "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400";
  }

  if (
    type.includes("code") ||
    type.includes("json")
  ) {
    return "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400";
  }

  return "bg-green-50 text-green-600 dark:bg-green-950/60 dark:text-green-400";
}

function getPreviewKind(document) {
  const mimeType = String(
    document?.mime_type ||
      document?.mimeType ||
      ""
  ).toLowerCase();

  const fileName =
    getFileName(document).toLowerCase();

  if (
    mimeType.startsWith("image/")
  ) {
    return "image";
  }

  if (
    mimeType === "application/pdf" ||
    fileName.endsWith(".pdf")
  ) {
    return "pdf";
  }

  if (
    mimeType.startsWith("video/")
  ) {
    return "video";
  }

  return "other";
}

/*
|--------------------------------------------------------------------------
| COMPONENT
|--------------------------------------------------------------------------
*/

export default function DocumentDetailsModal({
  open = false,
  document = null,
  onClose,
  onEdit,
  onDelete,
}) {
  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    previewUrl,
    setPreviewUrl,
  ] = useState("");

  const [
    previewBlob,
    setPreviewBlob,
  ] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Derived document information
  |--------------------------------------------------------------------------
  */

  const FileIcon = useMemo(
    () =>
      getFileIcon(
        document
      ),
    [document]
  );

  const iconClasses = useMemo(
    () =>
      getFileIconClasses(
        document
      ),
    [document]
  );

  const previewKind = useMemo(
    () =>
      getPreviewKind(
        document
      ),
    [document]
  );

  const documentName =
    getDocumentName(
      document
    );

  const fileName =
    getFileName(
      document
    );

  const projectName =
    getProjectName(
      document
    );

  const uploaderName =
    getUploaderName(
      document
    );

  const fileExtension =
    getFileExtension(
      document
    );

  const version =
    Number(
      document?.version
    ) || 1;

  /*
  |--------------------------------------------------------------------------
  | Reset modal state
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open) {
      setLoading(false);
      setError("");
      setPreviewUrl("");
      setPreviewBlob(null);

      return;
    }

    setLoading(false);
    setError("");
    setPreviewUrl("");
    setPreviewBlob(null);
  }, [
    open,
    document?.id,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Cleanup generated object URL
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(
          previewUrl
        );
      }
    };
  }, [
    previewUrl,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Close
  |--------------------------------------------------------------------------
  */

  function handleClose() {
    if (loading) {
      return;
    }

    onClose?.();
  }

  /*
  |--------------------------------------------------------------------------
  | Authenticated document retrieval
  |--------------------------------------------------------------------------
  */

  async function retrieveDocument() {
    if (!document?.id) {
      throw new Error(
        "Document ID is required."
      );
    }

    const result =
      await fetchAuthenticatedDocument(
        document.id
      );

    if (!result?.blob) {
      throw new Error(
        "The document could not be retrieved."
      );
    }

    return result;
  }

  /*
  |--------------------------------------------------------------------------
  | Preview
  |--------------------------------------------------------------------------
  */

  async function handlePreview() {
    if (!document?.id) {
      setError(
        "This document does not have a valid ID."
      );

      return;
    }

    try {
      setLoading(true);
      setError("");

      const result =
        await retrieveDocument();

      const objectUrl =
        URL.createObjectURL(
          result.blob
        );

      setPreviewUrl(
        objectUrl
      );

      setPreviewBlob(
        result.blob
      );

      /*
      |--------------------------------------------------------------------------
      | Open preview in a new browser tab.
      |--------------------------------------------------------------------------
      |
      | The blob URL is generated locally from the authenticated response.
      | The private R2 URL is never exposed to the UI.
      |--------------------------------------------------------------------------
      */

      window.open(
        objectUrl,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (err) {
      console.error(
        "Failed to preview document:",
        err
      );

      setError(
        err?.message ||
          "Unable to open this document."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Download
  |--------------------------------------------------------------------------
  */

  async function handleDownload() {
    if (!document?.id) {
      setError(
        "This document does not have a valid ID."
      );

      return;
    }

    try {
      setLoading(true);
      setError("");

      const result =
        await retrieveDocument();

      const objectUrl =
        URL.createObjectURL(
          result.blob
        );

      const anchor =
        window.document.createElement(
          "a"
        );

      anchor.href =
        objectUrl;

      anchor.download =
        fileName ||
        `document-${document.id}`;

      anchor.rel =
        "noopener";

      window.document.body.appendChild(
        anchor
      );

      anchor.click();

      anchor.remove();

      /*
      |--------------------------------------------------------------------------
      | Give the browser enough time to start the download before cleanup.
      |--------------------------------------------------------------------------
      */

      window.setTimeout(
        () => {
          URL.revokeObjectURL(
            objectUrl
          );
        },
        1000
      );
    } catch (err) {
      console.error(
        "Failed to download document:",
        err
      );

      setError(
        err?.message ||
          "Unable to download this document."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Edit
  |--------------------------------------------------------------------------
  */

  function handleEdit() {
    if (!document?.id) {
      return;
    }

    onEdit?.(document);
  }

  /*
  |--------------------------------------------------------------------------
  | Delete
  |--------------------------------------------------------------------------
  */

  async function handleDelete() {
    if (!document?.id) {
      return;
    }

    onDelete?.(document);
  }

  /*
  |--------------------------------------------------------------------------
  | Keyboard handling
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        handleClose();
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    open,
    loading,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Render guard
  |--------------------------------------------------------------------------
  */

  if (!open || !document) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          handleClose();
        }
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-details-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
      >
        {/* HEADER */}

        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-5 dark:border-slate-800 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconClasses}`}
            >
              <FileIcon size={20} />
            </div>

            <div className="min-w-0">
              <h2
                id="document-details-title"
                className="truncate text-lg font-bold text-slate-900 dark:text-slate-100"
                title={documentName}
              >
                {documentName}
              </h2>

              <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
                {fileName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close document details"
            className="ml-4 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={19} />
          </button>
        </div>

        {/* CONTENT */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-6 p-6 sm:p-7">
            {/* ERROR */}

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/60 dark:bg-red-950/40">
                <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                  Unable to access document
                </p>

                <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                  {error}
                </p>
              </div>
            )}

            {/* DOCUMENT SUMMARY */}

            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${iconClasses}`}
                  >
                    <FileIcon size={25} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                      {documentName}
                    </p>

                    <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
                      {fileName}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300 dark:shadow-none">
                        {formatDocumentType(
                          document
                        )}
                      </span>

                      {fileExtension && (
                        <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-400 dark:shadow-none">
                          {fileExtension}
                        </span>
                      )}

                      <span className="inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700 dark:bg-green-950/60 dark:text-green-400">
                        v{version}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePreview}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-green-800 dark:hover:bg-green-950/40 dark:hover:text-green-400"
                  >
                    {loading ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <Eye size={16} />
                    )}

                    {loading
                      ? "Opening..."
                      : "View"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-600 dark:hover:bg-green-500"
                  >
                    <Download size={16} />

                    Download
                  </button>
                </div>
              </div>
            </section>

            {/* DOCUMENT INFORMATION */}

            <section>
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Document Information
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Metadata and ownership information for this document.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* TYPE */}

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 dark:bg-green-950/60">
                      <FileText
                        size={17}
                        className="text-green-600 dark:text-green-400"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        Document Type
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {formatDocumentType(
                          document
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* SIZE */}

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60">
                      <HardDrive
                        size={17}
                        className="text-blue-600 dark:text-blue-400"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        File Size
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {formatFileSize(
                          document.file_size
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* PROJECT */}

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/60">
                      <FileText
                        size={17}
                        className="text-purple-600 dark:text-purple-400"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        Project
                      </p>

                      <p className="mt-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {projectName}
                      </p>

                      {document.project_code && (
                        <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">
                          {document.project_code}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* VERSION */}

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/60">
                      <FileText
                        size={17}
                        className="text-amber-600 dark:text-amber-400"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        Version
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Version {version}
                      </p>
                    </div>
                  </div>
                </div>

                {/* UPLOADED BY */}

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                      <User
                        size={17}
                        className="text-slate-600 dark:text-slate-300"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        Uploaded By
                      </p>

                      <p className="mt-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {uploaderName}
                      </p>

                      {document.uploader_email && (
                        <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">
                          {document.uploader_email}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* UPDATED */}

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                      <CalendarDays
                        size={17}
                        className="text-slate-600 dark:text-slate-300"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        Last Updated
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {formatDate(
                          document.updated_at ||
                            document.updatedAt
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* DESCRIPTION */}

            <section>
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Description
                </h3>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                {document.description ? (
                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300">
                    {document.description}
                  </p>
                ) : (
                  <p className="text-sm italic text-slate-400 dark:text-slate-500">
                    No description was provided for this document.
                  </p>
                )}
              </div>
            </section>

            {/* SECURITY */}

            <section className="rounded-2xl border border-green-100 bg-green-50 p-4 dark:border-green-900/60 dark:bg-green-950/40">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-900">
                  <ShieldCheck
                    size={18}
                    className="text-green-600 dark:text-green-400"
                  />
                </div>

                <div>
                  <p className="text-sm font-bold text-green-900 dark:text-green-200">
                    Secure document storage
                  </p>

                  <p className="mt-1 text-xs leading-5 text-green-700 dark:text-green-300">
                    This document is stored in private
                    secure storage. SiteVoxa verifies
                    your access before generating a
                    temporary signed URL for viewing or
                    downloading.
                  </p>
                </div>
              </div>
            </section>

            {/* PREVIEW STATUS */}

            {previewBlob && (
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <Eye
                    size={17}
                    className="text-green-600 dark:text-green-400"
                  />

                  <div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Document opened successfully
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      The authenticated document was
                      retrieved securely.
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 dark:border-slate-800 dark:bg-slate-950 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Trash2 size={16} />

            Delete
          </button>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Close
            </button>

            <button
              type="button"
              onClick={handleEdit}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-green-600 dark:hover:bg-green-500"
            >
              <Pencil size={16} />

              Edit Document
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}