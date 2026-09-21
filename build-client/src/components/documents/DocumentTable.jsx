import {
  FileText,
  FolderOpen,
} from "lucide-react";

import DocumentRow from "./DocumentRow";

export default function DocumentTable({
  documents = [],
  loading = false,
  onView,
  onEdit,
  onDelete,
}) {
  /*
  |--------------------------------------------------------------------------
  | Loading state
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex min-h-[320px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-green-600 dark:border-slate-700 dark:border-t-emerald-500" />

            <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Loading documents...
            </p>

            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Retrieving your project files.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Empty state
  |--------------------------------------------------------------------------
  */

  if (!documents.length) {
    return (
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex min-h-[320px] items-center justify-center px-6 py-12">
          <div className="max-w-sm text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800">
              <FolderOpen
                size={26}
                className="text-slate-400 dark:text-slate-500"
              />
            </div>

            <h3 className="mt-5 text-base font-bold text-slate-800 dark:text-slate-100">
              No documents found
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Upload your first project document to
              start building your document library.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Documents table
  |--------------------------------------------------------------------------
  */

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      {/* Desktop table */}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Document
              </th>

              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Project
              </th>

              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Type
              </th>

              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Version
              </th>

              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Uploaded By
              </th>

              <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {documents.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile document cards */}

      <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
        {documents.map((document) => (
          <div
            key={document.id}
            className="p-5 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 dark:bg-emerald-950/60">
                <FileText
                  size={20}
                  className="text-green-600 dark:text-emerald-400"
                />
              </div>

              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    onView?.(document)
                  }
                  className="block max-w-full truncate text-left text-sm font-bold text-slate-800 transition hover:text-green-600 dark:text-slate-100 dark:hover:text-emerald-400"
                >
                  {document.name ||
                    document.file_name ||
                    "Unnamed document"}
                </button>

                <p className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">
                  {document.file_name ||
                    "No filename"}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Project
                </p>

                <p className="mt-1 truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                  {document.project_name ||
                    "Company Document"}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Type
                </p>

                <p className="mt-1 capitalize text-sm font-medium text-slate-700 dark:text-slate-200">
                  {String(
                    document.document_type ||
                      "other"
                  ).replace(
                    /_/g,
                    " "
                  )}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Version
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                  v{document.version || 1}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Uploaded By
                </p>

                <p className="mt-1 truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                  {[
                    document.uploader_first_name,
                    document.uploader_last_name,
                  ]
                    .filter(Boolean)
                    .join(" ") ||
                    document.uploader_email ||
                    "Unknown"}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  onView?.(document)
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
              >
                View
              </button>

              <button
                type="button"
                onClick={() =>
                  onEdit?.(document)
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() =>
                  onDelete?.(document)
                }
                className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/70"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}