import DropdownSelect from "@/components/ui/DropdownSelect";
import {
  FileText,
  Pencil,
  Upload,
  X,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import {
  uploadDocument,
} from "@/services/documentService";

const DOCUMENT_TYPES = [
  {
    value: "contract",
    label: "Contract",
  },
  {
    value: "drawing",
    label: "Drawing",
  },
  {
    value: "report",
    label: "Report",
  },
  {
    value: "invoice",
    label: "Invoice",
  },
  {
    value: "permit",
    label: "Permit",
  },
  {
    value: "specification",
    label: "Specification",
  },
  {
    value: "photo",
    label: "Photo",
  },
  {
    value: "other",
    label: "Other",
  },
];

function getInitialForm() {
  return {
    name: "",
    description: "",
    documentType: "other",
    projectId: "",
  };
}

function formatFileSize(bytes) {
  if (
    bytes === undefined ||
    bytes === null ||
    bytes === ""
  ) {
    return "";
  }

  const numericBytes = Number(bytes);

  if (
    !Number.isFinite(numericBytes) ||
    numericBytes < 0
  ) {
    return "";
  }

  if (numericBytes < 1024) {
    return `${numericBytes} B`;
  }

  if (
    numericBytes <
    1024 * 1024
  ) {
    return `${(
      numericBytes / 1024
    ).toFixed(1)} KB`;
  }

  if (
    numericBytes <
    1024 * 1024 * 1024
  ) {
    return `${(
      numericBytes /
      (1024 * 1024)
    ).toFixed(1)} MB`;
  }

  return `${(
    numericBytes /
    (1024 * 1024 * 1024)
  ).toFixed(1)} GB`;
}

export default function DocumentUploadModal({
  open,
  onClose,
  onSubmit,
  document = null,
  saving = false,
  projectId = "",
}) {
  const [
    form,
    setForm,
  ] = useState(
    getInitialForm()
  );

  const [
    selectedFile,
    setSelectedFile,
  ] = useState(null);

  const [
    error,
    setError,
  ] = useState("");

  const isEditMode =
    Boolean(document?.id);

  const currentProjectId =
    projectId ||
    document?.project_id ||
    document?.projectId ||
    "";

  useEffect(() => {
    if (!open) {
      return;
    }

    if (document?.id) {
      setForm({
        name:
          document.name ||
          document.file_name ||
          document.fileName ||
          "",

        description:
          document.description || "",

        documentType:
          document.document_type ||
          document.documentType ||
          "other",

        projectId:
          currentProjectId,
      });

      setSelectedFile(null);
      setError("");

      return;
    }

    setForm({
      ...getInitialForm(),

      projectId:
        currentProjectId,
    });

    setSelectedFile(null);
    setError("");
  }, [
    open,
    document,
    currentProjectId,
  ]);

  if (!open) {
    return null;
  }

  function handleChange(event) {
    const {
      name,
      value,
    } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  }

  function handleFileChange(event) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    setSelectedFile(file);

    if (!isEditMode) {
      setForm((current) => ({
        ...current,

        name:
          current.name.trim()
            ? current.name
            : file.name,
      }));
    }

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    const name =
      form.name.trim();

    /*
    |--------------------------------------------------------------------------
    | VALIDATE DOCUMENT NAME
    |--------------------------------------------------------------------------
    */

    if (!name) {
      setError(
        "Document name is required."
      );

      return;
    }

    /*
    |--------------------------------------------------------------------------
    | EDIT MODE
    |--------------------------------------------------------------------------
    */

    if (isEditMode) {
      try {
        const documentData = {
          name,

          description:
            form.description.trim() ||
            null,

          documentType:
            form.documentType ||
            "other",
        };

        if (onSubmit) {
          await onSubmit(
            documentData
          );
        }

        return;
      } catch (err) {
        console.error(
          "Failed to update document:",
          err
        );

        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to update document."
        );

        return;
      }
    }

    /*
    |--------------------------------------------------------------------------
    | UPLOAD MODE
    |--------------------------------------------------------------------------
    */

    if (!selectedFile) {
      setError(
        "Please select a document file."
      );

      return;
    }

    /*
    |--------------------------------------------------------------------------
    | IMPORTANT
    |--------------------------------------------------------------------------
    |
    | uploadDocument() expects:
    |
    | uploadDocument(file, options)
    |
    | NOT:
    |
    | uploadDocument({ file, ... })
    |
    |--------------------------------------------------------------------------
    */

    try {
      const uploadedDocument =
        await uploadDocument(
          selectedFile,
          {
            projectId:
              currentProjectId ||
              undefined,

            name,

            description:
              form.description.trim() ||
              "",

            documentType:
              form.documentType ||
              "other",
          }
        );

      /*
      |--------------------------------------------------------------------------
      | UPDATE DOCUMENT LIST
      |--------------------------------------------------------------------------
      */

      if (onSubmit) {
        await onSubmit(
          uploadedDocument
        );
      }
    } catch (err) {
      console.error(
        "Failed to upload document:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to upload document."
      );
    }
  }

  function handleClose() {
    if (saving) {
      return;
    }

    setError("");
    setSelectedFile(null);

    onClose?.();
  }

  const existingFileName =
    document?.file_name ||
    document?.fileName ||
    "";

  const existingFileSize =
    document?.file_size ??
    document?.fileSize;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          handleClose();
        }
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl transition-colors dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">

        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5 dark:border-slate-800 sm:px-7">

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-50 dark:bg-emerald-950/60">

              {isEditMode ? (
                <Pencil
                  size={20}
                  className="text-green-600 dark:text-emerald-400"
                />
              ) : (
                <FileText
                  size={20}
                  className="text-green-600 dark:text-emerald-400"
                />
              )}

            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isEditMode
                  ? "Edit Document"
                  : "Upload Document"}
              </h2>

              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {isEditMode
                  ? "Update your document information."
                  : "Add a document to SiteVoxa."}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={19} />
          </button>

        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[75vh] overflow-y-auto"
        >

          <div className="space-y-6 p-6 sm:p-7">

            {/* ERROR */}

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            {/* DOCUMENT FILE */}

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Document File
              </label>

              {isEditMode ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/60">

                  <div className="flex items-center gap-4">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-slate-900 dark:shadow-none">
                      <FileText
                        size={20}
                        className="text-green-600 dark:text-emerald-400"
                      />
                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {existingFileName ||
                          "Existing document file"}
                      </p>

                      {existingFileSize !==
                        undefined &&
                        existingFileSize !==
                          null && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {formatFileSize(
                              existingFileSize
                            )}
                          </p>
                        )}

                    </div>

                  </div>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    The existing file will remain unchanged.
                    Update the information below and save
                    your changes.
                  </p>

                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center transition hover:border-green-300 hover:bg-green-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/30">

                  <input
                    type="file"
                    className="hidden"
                    onChange={
                      handleFileChange
                    }
                    disabled={saving}
                  />

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-slate-900 dark:shadow-none">
                    <Upload
                      size={21}
                      className="text-green-600 dark:text-emerald-400"
                    />
                  </div>

                  <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {selectedFile
                      ? selectedFile.name
                      : "Choose a document"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {selectedFile
                      ? formatFileSize(
                          selectedFile.size
                        )
                      : "Select a file from your computer"}
                  </p>

                </label>
              )}

            </div>

            {/* DOCUMENT NAME */}

            <div>

              <label
                htmlFor="document-name"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Document Name
              </label>

              <input
                id="document-name"
                name="name"
                type="text"
                value={form.name}
                onChange={
                  handleChange
                }
                disabled={saving}
                placeholder="e.g. Building Contract"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-500/10 dark:disabled:bg-slate-800"
              />

            </div>

            {/* TYPE + PROJECT */}

            <div className="grid gap-5 sm:grid-cols-2">

              <div>

                <label
                  htmlFor="document-type"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Document Type
                </label>

                <DropdownSelect
                  id="document-type"
                  name="documentType"
                  value={
                    form.documentType
                  }
                  onChange={
                    handleChange
                  }
                  disabled={saving}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-500/10 dark:disabled:bg-slate-800"
                >
                  {DOCUMENT_TYPES.map(
                    (type) => (
                      <option
                        key={
                          type.value
                        }
                        value={
                          type.value
                        }
                        className="bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {type.label}
                      </option>
                    )
                  )}
                </DropdownSelect>

              </div>

              <div>

                <label
                  htmlFor="document-project"
                  className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Project
                </label>

                <input
                  id="document-project"
                  type="text"
                  value={
                    currentProjectId
                      ? "Project Document"
                      : "Company Document"
                  }
                  disabled
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                />

              </div>

            </div>

            {/* DESCRIPTION */}

            <div>

              <label
                htmlFor="document-description"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Description
              </label>

              <textarea
                id="document-description"
                name="description"
                value={
                  form.description
                }
                onChange={
                  handleChange
                }
                disabled={saving}
                rows={4}
                placeholder="Describe what this document contains..."
                className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-500 focus:ring-4 focus:ring-green-50 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-green-500 dark:focus:ring-green-500/10 dark:disabled:bg-slate-800"
              />

            </div>

            {/* SECURITY MESSAGE */}

            <div className="rounded-2xl border border-green-100 bg-green-50 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">

              <p className="text-sm font-medium text-green-800 dark:text-emerald-300">
                {isEditMode
                  ? "Your document information will be updated securely."
                  : "Your file will be securely uploaded and stored in SiteVoxa."}
              </p>

              <p className="mt-1 text-xs text-green-700 dark:text-emerald-400">
                {isEditMode
                  ? "The existing file will not be replaced."
                  : currentProjectId
                    ? "This document will be attached to the current project."
                    : "This document will be stored as a company document."}
              </p>

            </div>

          </div>

          {/* FOOTER */}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 dark:border-slate-800 dark:bg-slate-950 sm:flex-row sm:justify-end sm:px-7">

            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                (!isEditMode &&
                  !selectedFile)
              }
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                  {isEditMode
                    ? "Saving..."
                    : "Uploading..."}
                </>
              ) : isEditMode ? (
                <>
                  <Pencil size={17} />
                  Save Changes
                </>
              ) : (
                <>
                  <Upload size={17} />
                  Upload Document
                </>
              )}

            </button>

          </div>

        </form>
      </div>
    </div>
  );
}