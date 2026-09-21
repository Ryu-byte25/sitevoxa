import {
  Download,
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import DocumentUploadModal from "@/components/documents/DocumentUploadModal";
import {
  deleteDocument,
  getProjectDocuments,
} from "@/services/documentService";

function formatFileSize(value) {
  const bytes = Number(value);

  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unknown size";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDocumentName(document) {
  return (
    document?.name ||
    document?.file_name ||
    document?.fileName ||
    "Untitled document"
  );
}

function getFileName(document) {
  return (
    document?.file_name ||
    document?.fileName ||
    getDocumentName(document)
  );
}

function getMimeType(document) {
  return (
    document?.mime_type ||
    document?.mimeType ||
    ""
  ).toLowerCase();
}

function getDocumentIcon(document) {
  const mimeType = getMimeType(document);
  const fileName = getFileName(document).toLowerCase();

  if (
    mimeType.includes("pdf") ||
    fileName.endsWith(".pdf")
  ) {
    return FileText;
  }

  if (
    mimeType.includes("image") ||
    /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileName)
  ) {
    return FileImage;
  }

  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    /\.(xls|xlsx|csv)$/i.test(fileName)
  ) {
    return FileSpreadsheet;
  }

  if (
    mimeType.includes("zip") ||
    mimeType.includes("compressed") ||
    /\.(zip|rar|7z)$/i.test(fileName)
  ) {
    return FileArchive;
  }

  if (
    mimeType.includes("word") ||
    /\.(doc|docx)$/i.test(fileName)
  ) {
    return FileType2;
  }

  return File;
}

function getDocumentTypeLabel(document) {
  const type =
    document?.document_type ||
    document?.documentType ||
    "other";

  return String(type)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

export default function ProjectDocuments({
  projectId,
}) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadDocuments = useCallback(
    async () => {
      if (!projectId) {
        setDocuments([]);
        setLoading(false);
        setError("Project ID is missing.");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getProjectDocuments(projectId);

        setDocuments(
          Array.isArray(data) ? data : []
        );
      } catch (err) {
        console.error(
          "Failed to load project documents:",
          err
        );

        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to load project documents."
        );
      } finally {
        setLoading(false);
      }
    },
    [projectId]
  );

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const documentCount = useMemo(
    () => documents.length,
    [documents]
  );

  async function handleDocumentCreated(document) {
    if (!document) {
      await loadDocuments();
      return;
    }

    setDocuments((current) => {
      const exists = current.some(
        (item) =>
          String(item.id) ===
          String(document.id)
      );

      if (exists) {
        return current.map((item) =>
          String(item.id) ===
          String(document.id)
            ? document
            : item
        );
      }

      return [document, ...current];
    });

    setUploadOpen(false);
  }

  async function handleDelete(document) {
    const documentName =
      getDocumentName(document);

    const confirmed = window.confirm(
      `Delete "${documentName}"?\n\nThis will permanently remove the document.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(document.id);
      setError("");

      await deleteDocument(document.id);

      setDocuments((current) =>
        current.filter(
          (item) =>
            String(item.id) !==
            String(document.id)
        )
      );
    } catch (err) {
      console.error(
        "Failed to delete document:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to delete document."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function handleOpenDocument(document) {
    const url =
      document?.file_url ||
      document?.fileUrl ||
      document?.secure_url ||
      document?.url;

    if (!url) {
      setError(
        "This document does not have a valid file URL."
      );
      return;
    }

    window.open(
      url,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        {/* HEADER */}
        <div className="flex flex-col gap-4 border-b border-slate-100 p-6 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50 dark:bg-emerald-950/60">
              <FileText
                size={20}
                className="text-green-600 dark:text-emerald-400"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Project Documents
                </h2>

                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {documentCount}
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Contracts, drawings, reports and other
                files for this project.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 hover:shadow-md"
          >
            <Upload size={17} />
            Upload Document
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/60 dark:bg-red-950/40">
              <p className="text-sm font-medium text-red-700 dark:text-red-300">
                {error}
              </p>

              <button
                type="button"
                onClick={loadDocuments}
                className="text-sm font-semibold text-red-700 underline dark:text-red-300"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <Loader2
                size={28}
                className="animate-spin text-green-600 dark:text-emerald-400"
              />

              <p className="mt-4 font-semibold text-slate-800 dark:text-slate-200">
                Loading documents...
              </p>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Retrieving project files from SiteVoxa.
              </p>
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-slate-900 dark:shadow-none">
                <FileText
                  size={24}
                  className="text-slate-400 dark:text-slate-500"
                />
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-800 dark:text-slate-200">
                No project documents yet
              </h3>

              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                Upload contracts, drawings, reports,
                permits and other project files.
              </p>

              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
              >
                <Upload size={17} />
                Upload First Document
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((document) => {
                const Icon =
                  getDocumentIcon(document);

                const name =
                  getDocumentName(document);

                const fileName =
                  getFileName(document);

                const fileSize =
                  formatFileSize(
                    document?.file_size ??
                      document?.fileSize
                  );

                const type =
                  getDocumentTypeLabel(document);

                const uploadedAt =
                  document?.created_at ||
                  document?.createdAt;

                const isDeleting =
                  String(deletingId) ===
                  String(document.id);

                return (
                  <div
                    key={document.id}
                    className="group flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-green-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800 dark:hover:bg-slate-900/80 dark:hover:shadow-none sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-50 dark:bg-emerald-950/60">
                        <Icon
                          size={22}
                          className="text-green-600 dark:text-emerald-400"
                        />
                      </div>

                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenDocument(
                              document
                            )
                          }
                          className="block max-w-full truncate text-left text-sm font-bold text-slate-800 transition hover:text-green-600 dark:text-slate-100 dark:hover:text-emerald-400"
                          title={name}
                        >
                          {name}
                        </button>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>{fileName}</span>

                          <span>•</span>

                          <span>{fileSize}</span>

                          <span>•</span>

                          <span>{type}</span>

                          <span>•</span>

                          <span>
                            {formatDate(uploadedAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenDocument(
                            document
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                      >
                        <Download size={16} />
                        Open
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDelete(document)
                        }
                        disabled={isDeleting}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        title="Delete document"
                      >
                        {isDeleting ? (
                          <Loader2
                            size={17}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2 size={17} />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <DocumentUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        projectId={projectId}
        onDocumentCreated={
          handleDocumentCreated
        }
      />
    </>
  );
}