import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import {
  getCompanyDocuments,
  getProjectDocuments,
  getDocumentById,
  uploadDocument,
  createDocument as createDocumentApi,
  updateDocument as updateDocumentApi,
  deleteDocument as deleteDocumentApi,
} from "@/services/documentService";


const DocumentContext =
  createContext(null);


/*
|--------------------------------------------------------------------------
| Document Provider
|--------------------------------------------------------------------------
*/

export function DocumentProvider({
  children,
}) {
  const [documents, setDocuments] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [uploading, setUploading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");


  /*
  |--------------------------------------------------------------------------
  | Clear documents
  |--------------------------------------------------------------------------
  */

  const clearDocuments =
    useCallback(() => {
      setDocuments([]);
      setError("");
    }, []);


  /*
  |--------------------------------------------------------------------------
  | Fetch company documents
  |--------------------------------------------------------------------------
  */

  const fetchCompanyDocuments =
    useCallback(async () => {
      try {
        setLoading(true);
        setError("");

        const data =
          await getCompanyDocuments();

        const safeDocuments =
          Array.isArray(data)
            ? data
            : [];

        setDocuments(
          safeDocuments
        );

        return safeDocuments;
      } catch (err) {
        console.error(
          "Failed to fetch company documents:",
          err
        );

        const message =
          err?.response?.data?.message ||
          err?.message ||
          "Unable to retrieve documents.";

        setError(message);

        setDocuments([]);

        throw err;
      } finally {
        setLoading(false);
      }
    }, []);


  /*
  |--------------------------------------------------------------------------
  | Fetch project documents
  |--------------------------------------------------------------------------
  */

  const fetchProjectDocuments =
    useCallback(
      async (projectId) => {
        if (!projectId) {
          setDocuments([]);

          setError(
            "Project ID is required."
          );

          return [];
        }

        try {
          setLoading(true);
          setError("");

          const data =
            await getProjectDocuments(
              projectId
            );

          const safeDocuments =
            Array.isArray(data)
              ? data
              : [];

          setDocuments(
            safeDocuments
          );

          return safeDocuments;
        } catch (err) {
          console.error(
            "Failed to fetch project documents:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to retrieve project documents.";

          setError(message);

          setDocuments([]);

          throw err;
        } finally {
          setLoading(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Fetch single document
  |--------------------------------------------------------------------------
  */

  const fetchDocument =
    useCallback(
      async (documentId) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        try {
          setError("");

          return await getDocumentById(
            documentId
          );
        } catch (err) {
          console.error(
            "Failed to fetch document:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to retrieve document.";

          setError(message);

          throw err;
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Upload document
  |--------------------------------------------------------------------------
  |
  | IMPORTANT:
  |
  | documentService.uploadDocument() expects one object.
  |
  | We preserve this context API:
  |
  | upload(file, options)
  |
  | and translate it correctly here.
  |
  |--------------------------------------------------------------------------
  */

  const upload =
    useCallback(
      async (
        file,
        options = {}
      ) => {
        if (!file) {
          const uploadError =
            new Error(
              "Document file is required."
            );

          setError(
            uploadError.message
          );

          throw uploadError;
        }

        try {
          setUploading(true);
          setError("");

          const newDocument =
            await uploadDocument({
              file,

              projectId:
                options?.projectId ??
                null,

              name:
                options?.name ??
                file.name ??
                "",

              description:
                options?.description ??
                "",

              documentType:
                options?.documentType ??
                "other",

              onUploadProgress:
                options?.onUploadProgress,
            });

          if (newDocument) {
            setDocuments(
              (currentDocuments) => [
                newDocument,
                ...currentDocuments,
              ]
            );
          }

          return newDocument;
        } catch (err) {
          console.error(
            "Failed to upload document:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to upload document.";

          setError(message);

          throw err;
        } finally {
          setUploading(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Create document
  |--------------------------------------------------------------------------
  */

  const createDocument =
    useCallback(
      async (documentData) => {
        if (!documentData) {
          throw new Error(
            "Document data is required."
          );
        }

        try {
          setSaving(true);
          setError("");

          const newDocument =
            await createDocumentApi(
              documentData
            );

          if (newDocument) {
            setDocuments(
              (currentDocuments) => [
                newDocument,
                ...currentDocuments,
              ]
            );
          }

          return newDocument;
        } catch (err) {
          console.error(
            "Failed to create document:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to create document.";

          setError(message);

          throw err;
        } finally {
          setSaving(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Update document
  |--------------------------------------------------------------------------
  */

  const updateDocument =
    useCallback(
      async (
        documentId,
        documentData
      ) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        if (!documentData) {
          throw new Error(
            "Document data is required."
          );
        }

        try {
          setSaving(true);
          setError("");

          const updatedDocument =
            await updateDocumentApi(
              documentId,
              documentData
            );

          if (updatedDocument) {
            setDocuments(
              (currentDocuments) =>
                currentDocuments.map(
                  (document) =>
                    String(
                      document.id
                    ) ===
                    String(
                      updatedDocument.id
                    )
                      ? {
                          ...document,
                          ...updatedDocument,
                        }
                      : document
                )
            );
          }

          return updatedDocument;
        } catch (err) {
          console.error(
            "Failed to update document:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to update document.";

          setError(message);

          throw err;
        } finally {
          setSaving(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Delete document
  |--------------------------------------------------------------------------
  */

  const removeDocument =
    useCallback(
      async (documentId) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        try {
          setSaving(true);
          setError("");

          const deletedDocument =
            await deleteDocumentApi(
              documentId
            );

          setDocuments(
            (currentDocuments) =>
              currentDocuments.filter(
                (document) =>
                  String(
                    document.id
                  ) !==
                  String(documentId)
              )
          );

          return deletedDocument;
        } catch (err) {
          console.error(
            "Failed to delete document:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to delete document.";

          setError(message);

          throw err;
        } finally {
          setSaving(false);
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Add document locally
  |--------------------------------------------------------------------------
  */

  const addDocumentLocally =
    useCallback(
      (document) => {
        if (!document) {
          return;
        }

        setDocuments(
          (currentDocuments) => [
            document,
            ...currentDocuments,
          ]
        );
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Update document locally
  |--------------------------------------------------------------------------
  */

  const updateDocumentLocally =
    useCallback(
      (
        documentId,
        changes
      ) => {
        setDocuments(
          (currentDocuments) =>
            currentDocuments.map(
              (document) =>
                String(
                  document.id
                ) ===
                String(documentId)
                  ? {
                      ...document,
                      ...changes,
                    }
                  : document
            )
        );
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Remove document locally
  |--------------------------------------------------------------------------
  */

  const removeDocumentLocally =
    useCallback(
      (documentId) => {
        setDocuments(
          (currentDocuments) =>
            currentDocuments.filter(
              (document) =>
                String(
                  document.id
                ) !==
                String(documentId)
            )
        );
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Clear error
  |--------------------------------------------------------------------------
  */

  const clearError =
    useCallback(() => {
      setError("");
    }, []);


  /*
  |--------------------------------------------------------------------------
  | Statistics
  |--------------------------------------------------------------------------
  */

  const statistics =
    useMemo(() => {
      const total =
        documents.length;

      const projectDocuments =
        documents.filter(
          (document) =>
            Boolean(
              document.project_id
            )
        ).length;

      const companyDocuments =
        documents.filter(
          (document) =>
            !document.project_id
        ).length;

      const totalSize =
        documents.reduce(
          (total, document) =>
            total +
            Number(
              document.file_size || 0
            ),
          0
        );

      const documentTypes =
        documents.reduce(
          (types, document) => {
            const type =
              document.document_type ||
              "other";

            types[type] =
              (types[type] || 0) + 1;

            return types;
          },
          {}
        );

      return {
        total,
        projectDocuments,
        companyDocuments,
        totalSize,
        documentTypes,
      };
    }, [documents]);


  /*
  |--------------------------------------------------------------------------
  | Context value
  |--------------------------------------------------------------------------
  */

  const value =
    useMemo(
      () => ({
        documents,

        loading,

        uploading,

        saving,

        error,

        statistics,

        fetchCompanyDocuments,

        fetchProjectDocuments,

        fetchDocument,

        upload,

        createDocument,

        updateDocument,

        removeDocument,

        addDocumentLocally,

        updateDocumentLocally,

        removeDocumentLocally,

        clearDocuments,

        clearError,
      }),
      [
        documents,
        loading,
        uploading,
        saving,
        error,
        statistics,
        fetchCompanyDocuments,
        fetchProjectDocuments,
        fetchDocument,
        upload,
        createDocument,
        updateDocument,
        removeDocument,
        addDocumentLocally,
        updateDocumentLocally,
        removeDocumentLocally,
        clearDocuments,
        clearError,
      ]
    );


  return (
    <DocumentContext.Provider
      value={value}
    >
      {children}
    </DocumentContext.Provider>
  );
}


/*
|--------------------------------------------------------------------------
| useDocuments
|--------------------------------------------------------------------------
*/

export function useDocuments() {
  const context =
    useContext(
      DocumentContext
    );

  if (!context) {
    throw new Error(
      "useDocuments must be used inside a DocumentProvider."
    );
  }

  return context;
}