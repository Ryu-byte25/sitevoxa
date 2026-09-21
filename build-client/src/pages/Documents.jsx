import {
  FileText,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  deleteDocument,
  getDocuments,
  updateDocument,
} from "@/services/documentService";

import DocumentFilters from "@/components/documents/DocumentFilters";
import DocumentTable from "@/components/documents/DocumentTable";
import DocumentUploadModal from "@/components/documents/DocumentUploadModal";
import DocumentDetailsModal from "@/components/documents/DocumentDetailsModal";

/*
|--------------------------------------------------------------------------
| FRONTEND — Documents.jsx
|--------------------------------------------------------------------------
|
| SiteVoxa Documents page.
|
| Responsibilities:
|
| - Load company documents
| - Search documents
| - Filter documents by type
| - Open document details
| - Open upload modal
| - Open edit modal
| - Delete documents
| - Refresh document list
|
| File upload itself is handled by:
|
| DocumentUploadModal
|        ↓
| uploadDocument()
|        ↓
| SiteVoxa API
|        ↓
| Cloudflare R2
|
|--------------------------------------------------------------------------
*/

export default function Documents() {
  /*
  |--------------------------------------------------------------------------
  | STATE
  |--------------------------------------------------------------------------
  */

  const [documents, setDocuments] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [documentType, setDocumentType] = useState("all");

  const [selectedDocument, setSelectedDocument] = useState(null);

  const [isUploadModalOpen, setIsUploadModalOpen] =
    useState(false);

  const [editingDocument, setEditingDocument] =
    useState(null);

  const [saving, setSaving] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | LOAD DOCUMENTS
  |--------------------------------------------------------------------------
  */

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getDocuments();

      setDocuments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(
        "Failed to load documents:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to retrieve documents."
      );

      setDocuments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /*
  |--------------------------------------------------------------------------
  | INITIAL LOAD
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  /*
  |--------------------------------------------------------------------------
  | FILTER DOCUMENTS
  |--------------------------------------------------------------------------
  */

  const filteredDocuments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return documents.filter((document) => {
      const searchableValues = [
        document?.name,
        document?.file_name,
        document?.fileName,
        document?.description,
        document?.project_name,
        document?.projectName,
        document?.project_code,
        document?.projectCode,
        document?.document_type,
        document?.documentType,
        document?.uploader_first_name,
        document?.uploader_last_name,
        document?.uploader_email,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableValues
          .filter(Boolean)
          .some((value) =>
            String(value)
              .toLowerCase()
              .includes(normalizedSearch)
          );

      const currentType = String(
        document?.document_type ||
          document?.documentType ||
          "other"
      )
        .trim()
        .toLowerCase();

      const matchesType =
        documentType === "all" ||
        currentType === documentType;

      return matchesSearch && matchesType;
    });
  }, [documents, search, documentType]);

  /*
  |--------------------------------------------------------------------------
  | DOCUMENT SUBMIT
  |--------------------------------------------------------------------------
  |
  | Important:
  |
  | DocumentUploadModal handles NEW uploads itself.
  |
  | When editing, this function calls updateDocument().
  |
  | The modal calls onSubmit() after a successful upload,
  | so we simply refresh the list in that case.
  |
  |--------------------------------------------------------------------------
  */

  async function handleDocumentSubmit(documentData) {
    setSaving(true);
    setError("");

    try {
      /*
      |--------------------------------------------------------------------------
      | EDIT EXISTING DOCUMENT
      |--------------------------------------------------------------------------
      */

      if (editingDocument?.id) {
        const updated = await updateDocument(
          editingDocument.id,
          documentData
        );

        /*
        |--------------------------------------------------------------------------
        | Update the local document immediately.
        |--------------------------------------------------------------------------
        */

        if (updated) {
          setDocuments((current) =>
            current.map((document) =>
              document.id === editingDocument.id
                ? {
                    ...document,
                    ...updated,
                  }
                : document
            )
          );
        }

        /*
        |--------------------------------------------------------------------------
        | Close edit modal.
        |--------------------------------------------------------------------------
        */

        setIsUploadModalOpen(false);

        setEditingDocument(null);

        /*
        |--------------------------------------------------------------------------
        | Refresh from backend so the UI has the
        | authoritative database state.
        |--------------------------------------------------------------------------
        */

        await loadDocuments();

        return;
      }

      /*
      |--------------------------------------------------------------------------
      | NEW DOCUMENT
      |--------------------------------------------------------------------------
      |
      | DocumentUploadModal has already uploaded the file.
      |
      | documentData is therefore the response returned by
      | uploadDocument().
      |
      | We do NOT call createDocument() here.
      |--------------------------------------------------------------------------
      */

      setIsUploadModalOpen(false);

      setEditingDocument(null);

      /*
      |--------------------------------------------------------------------------
      | Refresh from backend.
      |--------------------------------------------------------------------------
      */

      await loadDocuments();
    } catch (err) {
      console.error(
        "Failed to save document:",
        err
      );

      /*
      |--------------------------------------------------------------------------
      | Preserve the error so the modal can display it.
      |--------------------------------------------------------------------------
      */

      throw err;
    } finally {
      setSaving(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | DELETE DOCUMENT
  |--------------------------------------------------------------------------
  */

  async function handleDeleteDocument(document) {
    if (!document?.id) {
      return;
    }

    const documentName =
      document?.name ||
      document?.file_name ||
      "this document";

    const confirmed = window.confirm(
      `Are you sure you want to delete "${documentName}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await deleteDocument(document.id);

      /*
      |--------------------------------------------------------------------------
      | Remove immediately from local state.
      |--------------------------------------------------------------------------
      */

      setDocuments((current) =>
        current.filter(
          (item) => item.id !== document.id
        )
      );

      /*
      |--------------------------------------------------------------------------
      | Close details modal if the deleted document
      | was currently open.
      |--------------------------------------------------------------------------
      */

      if (
        selectedDocument?.id === document.id
      ) {
        setSelectedDocument(null);
      }

      /*
      |--------------------------------------------------------------------------
      | Close edit modal if necessary.
      |--------------------------------------------------------------------------
      */

      if (
        editingDocument?.id === document.id
      ) {
        setEditingDocument(null);

        setIsUploadModalOpen(false);
      }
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
    }
  }

  /*
  |--------------------------------------------------------------------------
  | CREATE / UPLOAD DOCUMENT
  |--------------------------------------------------------------------------
  */

  function handleCreateDocument() {
    setError("");

    setEditingDocument(null);

    setIsUploadModalOpen(true);
  }

  /*
  |--------------------------------------------------------------------------
  | EDIT DOCUMENT
  |--------------------------------------------------------------------------
  */

  function handleEditDocument(document) {
    if (!document?.id) {
      return;
    }

    setError("");

    setSelectedDocument(null);

    setEditingDocument(document);

    setIsUploadModalOpen(true);
  }

  /*
  |--------------------------------------------------------------------------
  | CLOSE UPLOAD / EDIT MODAL
  |--------------------------------------------------------------------------
  */

  function handleCloseUploadModal() {
    if (saving) {
      return;
    }

    setIsUploadModalOpen(false);

    setEditingDocument(null);
  }

  /*
  |--------------------------------------------------------------------------
  | VIEW DOCUMENT DETAILS
  |--------------------------------------------------------------------------
  */

  function handleViewDocument(document) {
    if (!document?.id) {
      return;
    }

    setError("");

    setSelectedDocument(document);
  }

  /*
  |--------------------------------------------------------------------------
  | CLOSE DETAILS MODAL
  |--------------------------------------------------------------------------
  */

  function handleCloseDetailsModal() {
    setSelectedDocument(null);
  }

  /*
  |--------------------------------------------------------------------------
  | CLEAR FILTERS
  |--------------------------------------------------------------------------
  */

  function handleClearFilters() {
    setSearch("");

    setDocumentType("all");
  }

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <div className="space-y-6">
        {/* PAGE HEADER */}

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-50 dark:bg-green-950/60">
                <FileText
                  size={23}
                  className="text-green-600 dark:text-green-400"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                  Documents
                </h1>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Manage project files,
                  contracts, drawings,
                  reports and other
                  company documents from
                  one place.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={loadDocuments}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:bg-slate-800"
              >
                <RefreshCw
                  size={16}
                  className={
                    loading
                      ? "animate-spin"
                      : ""
                  }
                />

                Refresh
              </button>

              <button
                type="button"
                onClick={handleCreateDocument}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-green-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 dark:bg-green-600 dark:hover:bg-green-500"
              >
                <Plus size={17} />

                Upload Document
              </button>
            </div>
          </div>
        </section>

        {/* PAGE ERROR */}

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 dark:border-red-900/60 dark:bg-red-950/40">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-red-900 dark:text-red-200">
                  Something went wrong
                </p>

                <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={loadDocuments}
                disabled={loading}
                className="inline-flex items-center justify-center rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* FILTERS */}

        <DocumentFilters
          search={search}
          documentType={documentType}
          onSearchChange={setSearch}
          onDocumentTypeChange={
            setDocumentType
          }
          onClear={handleClearFilters}
        />

        {/* RESULTS SUMMARY */}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Company Documents
            </h2>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              {loading
                ? "Loading documents..."
                : `${filteredDocuments.length} document${
                    filteredDocuments.length ===
                    1
                      ? ""
                      : "s"
                  } found`}
            </p>
          </div>

          {(search ||
            documentType !== "all") && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-green-600 transition hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
            >
              <Search size={15} />

              Clear filters
            </button>
          )}
        </div>

        {/* DOCUMENT TABLE */}

        <DocumentTable
          documents={filteredDocuments}
          loading={loading}
          onView={handleViewDocument}
          onEdit={handleEditDocument}
          onDelete={handleDeleteDocument}
          onUpload={handleCreateDocument}
        />
      </div>

      {/* UPLOAD / EDIT MODAL */}

      <DocumentUploadModal
        open={isUploadModalOpen}
        onClose={handleCloseUploadModal}
        document={editingDocument}
        onSubmit={handleDocumentSubmit}
        saving={saving}
      />

      {/* DETAILS MODAL */}

      <DocumentDetailsModal
        open={Boolean(selectedDocument)}
        document={selectedDocument}
        onClose={handleCloseDetailsModal}
        onEdit={handleEditDocument}
        onDelete={handleDeleteDocument}
      />
    </>
  );
}