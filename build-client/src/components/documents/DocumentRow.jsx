import {
  Download,
  Eye,
  FileArchive,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";

function getDocumentType(document) {
  return String(
    document?.document_type ||
      document?.documentType ||
      "other"
  ).toLowerCase();
}

function getFileIcon(document) {
  const type = getDocumentType(document);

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
  const type = getDocumentType(document);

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

  return "bg-green-50 text-green-600 dark:bg-emerald-950/60 dark:text-emerald-400";
}

function formatDocumentType(document) {
  const type = getDocumentType(document);

  return type
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

function formatFileSize(value) {
  const size = Number(value);

  if (!Number.isFinite(size) || size < 0) {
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
      Math.log(size) / Math.log(1024)
    ),
    units.length - 1
  );

  const formatted =
    size /
    Math.pow(1024, index);

  return `${formatted.toFixed(
    formatted >= 10 || index === 0
      ? 0
      : 1
  )} ${units[index]}`;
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

function getInitials(document) {
  const name = getUploaderName(
    document
  );

  if (!name || name === "Unknown user") {
    return "?";
  }

  const parts = name
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return `${parts[0][0]}${parts[
    parts.length - 1
  ][0]}`.toUpperCase();
}

function handleDownload(document) {
  const url =
    document?.file_url ||
    document?.fileUrl;

  if (!url) {
    return;
  }

  window.open(
    url,
    "_blank",
    "noopener,noreferrer"
  );
}

export default function DocumentRow({
  document,
  onView,
  onEdit,
  onDelete,
}) {
  if (!document) {
    return null;
  }

  const Icon = getFileIcon(document);

  const iconClasses =
    getFileIconClasses(document);

  const documentName =
    document.name ||
    document.file_name ||
    document.fileName ||
    "Unnamed document";

  const fileName =
    document.file_name ||
    document.fileName ||
    "No filename";

  const projectName =
    document.project_name ||
    document.projectName ||
    "Company Document";

  const version =
    Number(document.version) || 1;

  const uploaderName =
    getUploaderName(document);

  return (
    <tr className="group transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
      {/* DOCUMENT */}

      <td className="px-6 py-4">
        <div className="flex min-w-[260px] items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClasses}`}
          >
            <Icon size={20} />
          </div>

          <div className="min-w-0">
            <button
              type="button"
              onClick={() =>
                onView?.(document)
              }
              className="block max-w-[300px] truncate text-left text-sm font-bold text-slate-800 transition-colors hover:text-green-600 dark:text-slate-100 dark:hover:text-emerald-400"
              title={documentName}
            >
              {documentName}
            </button>

            <div className="mt-1 flex items-center gap-2">
              <p
                className="max-w-[280px] truncate text-xs text-slate-400 dark:text-slate-500"
                title={fileName}
              >
                {fileName}
              </p>

              {document.mime_type && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">
                    •
                  </span>

                  <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                    {document.mime_type}
                  </span>
                </>
              )}
            </div>

            {document.file_size !== undefined &&
              document.file_size !== null && (
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  {formatFileSize(
                    document.file_size
                  )}
                </p>
              )}
          </div>
        </div>
      </td>

      {/* PROJECT */}

      <td className="px-6 py-4">
        <div className="max-w-[200px]">
          <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
            {projectName}
          </p>

          {document.project_code && (
            <p className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">
              {document.project_code}
            </p>
          )}
        </div>
      </td>

      {/* TYPE */}

      <td className="px-6 py-4">
        <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {formatDocumentType(document)}
        </span>
      </td>

      {/* VERSION */}

      <td className="px-6 py-4">
        <div>
          <span className="inline-flex rounded-lg bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            v{version}
          </span>

          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
            {formatDate(
              document.updated_at
            )}
          </p>
        </div>
      </td>

      {/* UPLOADED BY */}

      <td className="px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {getInitials(document)}
          </div>

          <div className="min-w-0">
            <p className="max-w-[160px] truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
              {uploaderName}
            </p>

            {document.uploader_email && (
              <p className="max-w-[160px] truncate text-xs text-slate-400 dark:text-slate-500">
                {document.uploader_email}
              </p>
            )}
          </div>
        </div>
      </td>

      {/* ACTIONS */}

      <td className="px-6 py-4">
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() =>
              onView?.(document)
            }
            title="View document"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-green-50 hover:text-green-600 dark:text-slate-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
          >
            <Eye size={17} />
          </button>

          <button
            type="button"
            onClick={() =>
              handleDownload(document)
            }
            title="Open document"
            disabled={
              !(
                document.file_url ||
                document.fileUrl
              )
            }
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
          >
            <Download size={17} />
          </button>

          <button
            type="button"
            onClick={() =>
              onEdit?.(document)
            }
            title="Edit document"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-amber-50 hover:text-amber-600 dark:text-slate-400 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
          >
            <Pencil size={16} />
          </button>

          <button
            type="button"
            onClick={() =>
              onDelete?.(document)
            }
            title="Delete document"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 size={16} />
          </button>

          <button
            type="button"
            title="More actions"
            className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300 lg:flex"
          >
            <MoreHorizontal size={17} />
          </button>
        </div>
      </td>
    </tr>
  );
}