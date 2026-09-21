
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
  getDocumentSignedUrl,
  getDocumentViewUrl,
  fetchAuthenticatedDocument, downloadAuthenticatedDocument,
  uploadDocument,
  createDocument as createDocumentApi,
  updateDocument as updateDocumentApi,
  deleteDocument as deleteDocumentApi,
} from "@/services/documentService";


const DocumentContext = createContext(null);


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
  | Get temporary R2 signed URL
  |--------------------------------------------------------------------------
  */

  const getSignedUrl =
    useCallback(
      async (documentId) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        try {
          setError("");

          return await getDocumentSignedUrl(
            documentId
          );
        } catch (err) {
          console.error(
            "Failed to generate document signed URL:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to generate document access URL.";

          setError(message);

          throw err;
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Get authenticated SiteVoxa document URL
  |--------------------------------------------------------------------------
  |
  | This is the backend endpoint:
  |
  | /documents/:documentId/view
  |
  |--------------------------------------------------------------------------
  */

  const getViewUrl =
    useCallback(
      (documentId) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        return getDocumentViewUrl(
          documentId
        );
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Fetch authenticated document
  |--------------------------------------------------------------------------
  |
  | Returns a Blob.
  |
  |--------------------------------------------------------------------------
  */

  const fetchDocumentFile =
    useCallback(
      async (documentId) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        try {
          setError("");

          return await fetchAuthenticatedDocument(
            documentId
          );
        } catch (err) {
          console.error(
            "Failed to fetch document file:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to open document.";

          setError(message);

          throw err;
        }
      },
      []
    );


  /*
  |--------------------------------------------------------------------------
  | Download authenticated document
  |--------------------------------------------------------------------------
  */

  const downloadDocument =
    useCallback(
      async (documentId) => {
        if (!documentId) {
          throw new Error(
            "Document ID is required."
          );
        }

        try {
          setError("");

          return await downloadAuthenticatedDocument(
            documentId
          );
        } catch (err) {
          console.error(
            "Failed to download document:",
            err
          );

          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Unable to download document.";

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
  | documentService.uploadDocument() expects one object:
  |
  | {
  |   file,
  |   projectId,
  |   name,
  |   description,
  |   documentType
  | }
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

          const {
            projectId = null,
            name = "",
            description = "",
            documentType = "other",
            onUploadProgress,
          } = options || {};

          const newDocument =
            await uploadDocument({
              file,

              projectId,

              name,

              description,

              documentType,

              onUploadProgress,
            });

          if (newDocument) {
            setDocuments(
              (currentDocuments) => [
                newDocument,
                ...currentDocuments.filter(
                  (document) =>
                    String(document.id) !==
                    String(newDocument.id)
                ),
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
  |
  | Compatibility method for the existing manual document endpoint.
  |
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
                ...currentDocuments.filter(
                  (document) =>
                    String(document.id) !==
                    String(newDocument.id)
                ),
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
            ...currentDocuments.filter(
              (existingDocument) =>
                String(existingDocument.id) !==
                String(document.id)
            ),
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
          (totalSize, document) =>
            totalSize +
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

        getSignedUrl,

        getViewUrl,

        fetchDocumentFile,

        downloadDocument,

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

        getSignedUrl,

        getViewUrl,

        fetchDocumentFile,

        downloadDocument,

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
