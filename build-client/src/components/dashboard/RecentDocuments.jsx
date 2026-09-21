import Card from "@/components/ui/Card";
import { FileText, Download } from "lucide-react";
import documents from "./documentsData";

export default function RecentDocuments() {
  return (
    <Card className="border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Recent Documents
        </h2>

        <button
          type="button"
          className="text-sm font-medium text-green-600 transition hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
        >
          View All
        </button>
      </div>

      <div className="space-y-4">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center justify-between gap-4"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="shrink-0 rounded-lg bg-green-100 p-2 dark:bg-green-950/60">
                <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>

              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                  {doc.name}
                </p>

                <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                  {doc.project} • {doc.date}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label={`Download ${doc.name}`}
              className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}