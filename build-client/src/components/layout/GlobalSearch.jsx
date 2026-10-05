import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, FolderKanban, Loader2, Search, UserRound, Users, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getProjects } from "@/services/projectService";
import { getWorkers } from "@/services/workerService";
import { getClients } from "@/services/clientService";
import { getCompanyDocuments } from "@/services/documentService";
import { getProjectTasks } from "@/services/taskService";

const MIN_QUERY = 2;

function textValue(...values) {
  return values.filter(Boolean).join(" ").toLowerCase();
}

function includesQuery(query, ...values) {
  return textValue(...values).includes(query);
}

function result(type, id, title, subtitle, path, icon) {
  return { type, id: String(id ?? title), title, subtitle, path, icon };
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const requestRef = useRef(0);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [shortcutLabel, setShortcutLabel] = useState("Ctrl K");

  const normalized = query.trim().toLowerCase();

  useEffect(() => {
    const platform = navigator.userAgentData?.platform || navigator.platform || "";
    const isApple = /Mac|iPhone|iPad|iPod/i.test(platform);
    setShortcutLabel(isApple ? "⌘ K" : "Ctrl K");
  }, []);

  useEffect(() => {
    function onShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  useEffect(() => {
    if (normalized.length < MIN_QUERY) {
      setResults([]);
      setLoading(false);
      return;
    }

    const requestId = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      const [projectsResult, workersResult, clientsResult, documentsResult] = await Promise.allSettled([
        getProjects(),
        getWorkers({ search: normalized }),
        getClients(),
        getCompanyDocuments(),
      ]);

      if (requestId !== requestRef.current) return;

      const projects = projectsResult.status === "fulfilled" ? projectsResult.value : [];
      const workers = workersResult.status === "fulfilled" ? workersResult.value : [];
      const clients = clientsResult.status === "fulfilled" ? clientsResult.value : [];
      const documents = documentsResult.status === "fulfilled" ? documentsResult.value : [];

      const next = [];

      projects
        .filter((p) => includesQuery(normalized, p.name, p.project_code, p.projectCode, p.location, p.client_name, p.clientName))
        .slice(0, 6)
        .forEach((p) => next.push(result("Project", p.id, p.name || p.project_code || "Project", [p.project_code || p.projectCode, p.location].filter(Boolean).join(" • "), `/projects/${p.id}`, FolderKanban)));

      workers
        .filter((w) => includesQuery(normalized, w.first_name, w.last_name, w.email, w.phone, w.trade, w.job_title, w.name))
        .slice(0, 5)
        .forEach((w) => next.push(result("Worker", w.id || w.worker_id, [w.first_name, w.last_name].filter(Boolean).join(" ") || w.name || w.email || "Worker", w.trade || w.job_title || w.email || "Company worker", "/workers", UserRound)));

      clients
        .filter((c) => includesQuery(normalized, c.name, c.company_name, c.contact_name, c.email, c.phone))
        .slice(0, 5)
        .forEach((c) => next.push(result("Client", c.id, c.name || c.company_name || c.contact_name || "Client", c.email || c.phone || "Client", `/clients/${c.id}`, Users)));

      documents
        .filter((d) => includesQuery(normalized, d.fileName, d.file_name, d.name, d.documentType, d.document_type, d.project_name))
        .slice(0, 5)
        .forEach((d) => next.push(result("Document", d.id || d.documentId, d.fileName || d.file_name || d.name || "Document", d.project_name || d.documentType || d.document_type || "Document", "/documents", FileText)));

      const matchingProjects = projects.filter((p) => p?.id).slice(0, 12);
      const taskSets = await Promise.allSettled(matchingProjects.map((p) => getProjectTasks(p.id)));
      if (requestId !== requestRef.current) return;

      taskSets.forEach((taskSet, index) => {
        if (taskSet.status !== "fulfilled") return;
        const project = matchingProjects[index];
        taskSet.value
          .filter((t) => includesQuery(normalized, t.title, t.description, t.status, t.priority))
          .slice(0, 3)
          .forEach((t) => next.push(result("Task", t.id, t.title || "Task", project.name || "Project task", `/projects/${project.id}/tasks`, FolderKanban)));
      });

      setResults(next.slice(0, 24));
      setActiveIndex(0);
      setLoading(false);
    }, 260);

    return () => window.clearTimeout(timer);
  }, [normalized]);

  const grouped = useMemo(() => {
    return results.reduce((acc, item) => {
      (acc[item.type] ||= []).push(item);
      return acc;
    }, {});
  }, [results]);

  function choose(item) {
    setOpen(false);
    setQuery("");
    navigate(item.path);
  }

  function onKeyDown(event) {
    if (!open && (event.key === "ArrowDown" || event.key === "Enter")) setOpen(true);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    }
    if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  }

  let flatIndex = -1;

  return (
    <>
      <div className="relative hidden w-full max-w-md sm:block">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          type="search"
          autoComplete="off"
          placeholder="Search SiteVoxa..."
          aria-label="Search SiteVoxa"
          aria-expanded={open}
          className="w-full rounded-xl border border-input/80 bg-muted/60 py-3 pl-11 pr-16 text-sm text-foreground outline-none transition-all duration-200 placeholder:text-muted-foreground hover:border-slate-300 hover:bg-background focus:border-green-500/50 focus:bg-background focus:ring-4 focus:ring-green-500/5 dark:hover:border-white/10"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">{shortcutLabel}</span>
      </div>

      <button type="button" onClick={() => { setOpen(true); requestAnimationFrame(() => inputRef.current?.focus()); }} className="rounded-xl border border-border bg-background p-2.5 text-muted-foreground transition hover:bg-accent hover:text-foreground sm:hidden" aria-label="Search SiteVoxa">
        <Search size={20} />
      </button>

      {open && (
        <div className="fixed inset-0 z-[120] bg-black/40 p-3 backdrop-blur-sm sm:flex sm:items-start sm:justify-center sm:pt-[11vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl">
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search size={19} className="shrink-0 text-green-600" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                autoFocus
                type="search"
                autoComplete="off"
                placeholder="Search projects, tasks, clients, workers and documents..."
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
              />
              {loading ? <Loader2 size={18} className="animate-spin text-green-600" /> : <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-muted-foreground hover:bg-accent" aria-label="Close search"><X size={18} /></button>}
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-2">
              {normalized.length < MIN_QUERY && <div className="px-5 py-10 text-center"><p className="text-sm font-semibold">Search your SiteVoxa workspace</p><p className="mt-1 text-xs text-muted-foreground">Type at least 2 characters. Press ↑ ↓ to move and Enter to open.</p></div>}
              {normalized.length >= MIN_QUERY && !loading && results.length === 0 && <div className="px-5 py-10 text-center"><p className="text-sm font-semibold">No matching records</p><p className="mt-1 text-xs text-muted-foreground">Try a project code, client, worker, task or document name.</p></div>}
              {Object.entries(grouped).map(([type, items]) => (
                <div key={type} className="mb-2 last:mb-0">
                  <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">{type}s</div>
                  {items.map((item) => {
                    flatIndex += 1;
                    const index = flatIndex;
                    const Icon = item.icon;
                    return <button key={`${item.type}-${item.id}`} type="button" onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(item)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${activeIndex === index ? "bg-green-50 dark:bg-green-950/30" : "hover:bg-accent"}`}>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Icon size={17} /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-foreground">{item.title}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.subtitle || item.type}</span></span>
                      <span className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold text-muted-foreground">{item.type}</span>
                    </button>;
                  })}
                </div>
              ))}
            </div>
            <div className="hidden items-center justify-between border-t border-border bg-muted/50 px-4 py-2 text-[10px] text-muted-foreground sm:flex"><span>SiteVoxa Global Search</span><span>Esc to close • {shortcutLabel} anywhere</span></div>
          </div>
        </div>
      )}
    </>
  );
}
