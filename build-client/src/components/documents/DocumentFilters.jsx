import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  FileText,
  Filter,
  FolderKanban,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

const DOCUMENT_TYPES = [
  {
    value: "all",
    label: "All Types",
  },
  {
    value: "contract",
    label: "Contracts",
  },
  {
    value: "drawing",
    label: "Drawings",
  },
  {
    value: "report",
    label: "Reports",
  },
  {
    value: "invoice",
    label: "Invoices",
  },
  {
    value: "budget",
    label: "Budget",
  },
  {
    value: "permit",
    label: "Permits",
  },
  {
    value: "photo",
    label: "Photos",
  },
  {
    value: "other",
    label: "Other",
  },
];

function normalizeType(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

export default function DocumentFilters({
  search = "",
  onSearchChange,
  documentType = "all",
  onDocumentTypeChange,
  projectId = "all",
  onProjectChange,
  projects = [],
  onReset,
}) {
  const hasFilters =
    Boolean(search?.trim()) ||
    normalizeType(documentType) !== "all" ||
    normalizeType(projectId) !== "all";

  function handleSearchChange(event) {
    onSearchChange?.(event.target.value);
  }

  function handleDocumentTypeChange(event) {
    onDocumentTypeChange?.(event.target.value);
  }

  function handleProjectChange(event) {
    onProjectChange?.(event.target.value);
  }

  function handleReset() {
    onReset?.();
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
      {/* HEADER */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 dark:bg-emerald-950/60">
            <Filter
              size={18}
              className="text-green-600 dark:text-emerald-400"
            />
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-slate-100">
              Document Library
            </h2>

            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Search and filter your project documents.
            </p>
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <RotateCcw size={14} />

            Reset Filters
          </button>
        )}
      </div>

      {/* FILTER CONTROLS */}

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px_240px]">
        {/* SEARCH */}

        <div className="relative">
          <Search
            size={17}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          />

          <input
            type="search"
            value={search}
            onChange={handleSearchChange}
            placeholder="Search documents..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-500/10"
          />

          {search && (
            <button
              type="button"
              onClick={() => onSearchChange?.("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* DOCUMENT TYPE */}

        <div className="relative">
          <FileText
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          />

          <DropdownSelect
            value={documentType || "all"}
            onChange={handleDocumentTypeChange}
            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm font-medium text-slate-700 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-green-500 dark:focus:ring-green-500/10"
          >
            {DOCUMENT_TYPES.map((type) => (
              <option
                key={type.value}
                value={type.value}
                className="bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200"
              >
                {type.label}
              </option>
            ))}
          </DropdownSelect>

          <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
            <svg
              width="14"
              height="14"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        {/* PROJECT */}

        <div className="relative">
          <FolderKanban
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          />

          <DropdownSelect
            value={projectId || "all"}
            onChange={handleProjectChange}
            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm font-medium text-slate-700 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-green-500 dark:focus:ring-green-500/10"
          >
            <option
              value="all"
              className="bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200"
            >
              All Projects
            </option>

            {projects.map((project) => {
              if (!project?.id) {
                return null;
              }

              return (
                <option
                  key={project.id}
                  value={project.id}
                  className="bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200"
                >
                  {project.name ||
                    project.project_name ||
                    "Unnamed Project"}
                </option>
              );
            })}
          </DropdownSelect>

          <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
            <svg
              width="14"
              height="14"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01-1.08 1.04l-4.25-4.51a.75.75 0 01-1.08 1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* ACTIVE FILTER SUMMARY */}

      {hasFilters && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
            Active filters:
          </span>

          {search?.trim() && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Search: "{search.trim()}"
            </span>
          )}

          {normalizeType(documentType) !== "all" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              Type:{" "}
              {
                DOCUMENT_TYPES.find(
                  (item) => item.value === documentType
                )?.label
              }
            </span>
          )}

          {normalizeType(projectId) !== "all" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
              Project:{" "}
              {projects.find(
                (project) =>
                  String(project.id) === String(projectId)
              )?.name || "Selected Project"}
            </span>
          )}
        </div>
      )}
    </section>
  );
}