
import {
  CalendarDays,
  Download,
  ExternalLink,
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  MoreVertical,
  User,
} from "lucide-react";


function formatFileSize(size) {
  if (
    size === null ||
    size === undefined ||
    size === ""
  ) {
    return "Unknown size";
  }

  const bytes = Number(size);

  if (!Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }

  if (bytes === 0) {
    return "0 Bytes";
  }

  const units = [
    "Bytes",
    "KB",
    "MB",
    "GB",
    "TB",
  ];

  const index = Math.floor(
    Math.log(bytes) /
      Math.log(1024)
  );

  const safeIndex = Math.min(
    index,
    units.length - 1
  );

  const value =
    bytes /
    Math.pow(1024, safeIndex);

  return `${value.toFixed(
    safeIndex === 0 ? 0 : 1
  )} ${units[safeIndex]}`;
}


function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString(
    "en-NG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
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


function getDocumentTypeLabel(type) {
  const labels = {
    contract: "Contract",
    drawing: "Drawing",
    report: "Report",
    invoice: "Invoice",
    estimate: "Estimate",
    proposal: "Proposal",
    permit: "Permit",
    photo: "Photo",
    specification: "Specification",
    schedule: "Schedule",
    meeting_minutes: "Meeting Minutes",
    other: "Other",
  };

  return (
    labels[type] ||
    "Other"
  );
}


function getDocumentIcon({
  mimeType,
  documentType,
}) {
  const mime =
    mimeType?.toLowerCase() || "";

  if (
    mime.startsWith("image/")
  ) {
    return FileImage;
  }

  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime.includes("csv")
  ) {
    return FileSpreadsheet;
  }

  if (
    mime.includes("pdf") ||
    mime.includes("word") ||
    mime.includes("text") ||
    mime.includes("document")
  ) {
    return FileText;
  }

  if (
    mime.includes("zip") ||
    mime.includes("compressed") ||
    mime.includes("rar")
  ) {
    return FileArchive;
  }

  if (
    documentType === "drawing" ||
    documentType === "report" ||
    documentType === "contract" ||
    documentType === "proposal" ||
    documentType === "permit" ||
    documentType === "specification"
  ) {
    return FileText;
  }

  return File;
}


function getIconContainerClasses(
  documentType
) {
  const styles = {
    contract:
      "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",

    drawing:
      "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400",

    report:
      "bg-green-50 text-green-600 dark:bg-green-950/60 dark:text-green-400",

    invoice:
      "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",

    estimate:
      "bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400",

    proposal:
      "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400",

    permit:
      "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400",

    photo:
      "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400",

    specification:
      "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",

    schedule:
      "bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400",

    meeting_minutes:
      "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",

    other:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };

  return (
    styles[documentType] ||
    styles.other
  );
}


function getProjectName(document) {
  return (
    document?.project_name ||
    "Company Document"
  );
}


export default function DocumentCard({
  document,
  onView,
  onEdit,
  onDelete,
}) {
  if (!document) {
    return null;
  }

  const Icon =
    getDocumentIcon({
      mimeType:
        document.mime_type,
      documentType:
        document.document_type,
    });

  const typeLabel =
    getDocumentTypeLabel(
      document.document_type
    );

  const uploaderName =
    getUploaderName(document);

  const fileSize =
    formatFileSize(
      document.file_size
    );

  const createdDate =
    formatDate(
      document.created_at
    );

  const projectName =
    getProjectName(document);

  const iconClasses =
    getIconContainerClasses(
      document.document_type
    );


  function handleView() {
    if (onView) {
      onView(document);
      return;
    }

    if (
      document.file_url
    ) {
      window.open(
        document.file_url,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }


  function handleDownload(event) {
    event.stopPropagation();

    if (!document.file_url) {
      return;
    }

    const link =
      window.document.createElement(
        "a"
      );

    link.href =
      document.file_url;

    link.target = "_blank";
    link.rel =
      "noopener noreferrer";

    link.click();
  }


  function handleEdit(event) {
    event.stopPropagation();

    if (onEdit) {
      onEdit(document);
    }
  }


  function handleDelete(event) {
    event.stopPropagation();

    if (onDelete) {
      onDelete(document);
    }
  }


  return (
    <article
      className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:border-slate-700 dark:hover:shadow-none"
    >
      {/* ------------------------------------------------------------- */}
      {/* HEADER */}
      {/* ------------------------------------------------------------- */}

      <div className="flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={handleView}
          className="flex min-w-0 items-start gap-3 text-left"
          title="Open document"
        >
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconClasses}`}
          >
            <Icon size={22} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
              {document.name ||
                document.file_name ||
                "Untitled Document"}
            </h3>

            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {document.file_name ||
                "No filename"}
            </p>
          </div>
        </button>

        {/* ----------------------------------------------------------- */}
        {/* ACTION MENU */}
        {/* ----------------------------------------------------------- */}

        <div className="relative shrink-0">
          <details className="group/menu">
            <summary
              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 [&::-webkit-details-marker]:hidden"
              title="Document actions"
            >
              <MoreVertical size={18} />
            </summary>

            <div className="absolute right-0 top-11 z-20 w-40 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:shadow-2xl">
              <button
                type="button"
                onClick={handleView}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ExternalLink size={15} />

                Open
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download size={15} />

                Download
              </button>

              {onEdit && (
                <button
                  type="button"
                  onClick={handleEdit}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Edit
                </button>
              )}

              {onDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  Delete
                </button>
              )}
            </div>
          </details>
        </div>
      </div>


      {/* ------------------------------------------------------------- */}
      {/* TYPE + VERSION */}
      {/* ------------------------------------------------------------- */}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {typeLabel}
        </span>

        <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-400">
          v{document.version || 1}
        </span>
      </div>


      {/* ------------------------------------------------------------- */}
      {/* DESCRIPTION */}
      {/* ------------------------------------------------------------- */}

      {document.description && (
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {document.description}
        </p>
      )}


      {/* ------------------------------------------------------------- */}
      {/* PROJECT */}
      {/* ------------------------------------------------------------- */}

      <div className="mt-5 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Project
        </p>

        <p className="mt-1 truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
          {projectName}
        </p>

        {document.project_code && (
          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
            {document.project_code}
          </p>
        )}
      </div>


      {/* ------------------------------------------------------------- */}
      {/* FOOTER */}
      {/* ------------------------------------------------------------- */}

      <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex min-w-0 items-center gap-2">
            <User
              size={14}
              className="shrink-0 text-slate-400 dark:text-slate-500"
            />

            <span className="truncate">
              {uploaderName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <CalendarDays
              size={13}
              className="text-slate-400 dark:text-slate-500"
            />

            {createdDate}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
            {fileSize}
          </span>

          <button
            type="button"
            onClick={handleView}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-green-600 transition hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/40"
          >
            Open Document

            <ExternalLink size={13} />
          </button>
        </div>
      </div>
    </article>
  );
}
