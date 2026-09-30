import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Loader2, Paperclip } from "lucide-react";
import { getMessageAttachmentUrl } from "@/services/messageService";

export default function MessageAttachment({ conversationId, message, isMine = false }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const key = message?.attachment_url;
  const name = message?.attachment_name || "Attachment";
  const type = String(message?.attachment_type || "application/octet-stream").toLowerCase();

  useEffect(() => {
    let active = true;
    if (!conversationId || !key) { setLoading(false); return undefined; }
    setLoading(true); setFailed(false);
    getMessageAttachmentUrl(conversationId, key)
      .then((value) => { if (active) setUrl(value || ""); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [conversationId, key]);

  const kind = useMemo(() => {
    if (type.startsWith("image/")) return "image";
    if (type.startsWith("audio/")) return "audio";
    if (type.startsWith("video/")) return "video";
    return "file";
  }, [type]);

  if (loading) return <div className="mt-2 flex items-center gap-2 text-xs opacity-70"><Loader2 size={14} className="animate-spin" />Loading attachment...</div>;
  if (failed || !url) return <div className="mt-2 flex items-center gap-2 text-xs opacity-70"><Paperclip size={14} />Attachment unavailable</div>;

  if (kind === "image") return <a href={url} target="_blank" rel="noreferrer" className="mt-2 block"><img src={url} alt={name} className="max-h-80 max-w-full rounded-xl object-contain" /></a>;
  if (kind === "audio") return <div className="mt-2 min-w-[220px]"><audio controls preload="metadata" src={url} className="h-10 w-full" /></div>;
  if (kind === "video") return <video controls preload="metadata" src={url} className="mt-2 max-h-80 max-w-full rounded-xl" />;

  return (
    <a href={url} target="_blank" rel="noreferrer" className={["mt-2 flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2 text-xs", isMine ? "border-white/20 bg-white/10" : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"].join(" ")}>
      <FileText size={18} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <Download size={15} className="shrink-0" />
    </a>
  );
}
