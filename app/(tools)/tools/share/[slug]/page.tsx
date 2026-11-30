"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Trash2 } from "lucide-react";

type SaveStatus = "Loading" | "Saving..." | "Saved" | "Error";

export default function SharedNotePage({ params }: { params: Promise<{ slug: string }> }) {
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<SaveStatus>("Loading");
  const [copied, setCopied] = useState<"text" | "link" | null>(null);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    params.then(async ({ slug: routeSlug }) => {
      if (cancelled) return;
      setSlug(routeSlug);

      try {
        const response = await fetch(`/api/share/${encodeURIComponent(routeSlug)}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Failed to load note");
        const note = await response.json();
        if (cancelled) return;
        setContent(note.content ?? "");
        setStatus("Saved");
        setLoaded(true);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setStatus("Error");
          setLoaded(true);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [params]);

  useEffect(() => {
    if (!loaded || !slug) return;

    if (saveTimer.current) clearTimeout(saveTimer.current);
    setStatus("Saving...");

    saveTimer.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/share/${encodeURIComponent(slug)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        });
        if (!response.ok) throw new Error("Failed to save note");
        setStatus("Saved");
      } catch (error) {
        console.error(error);
        setStatus("Error");
      }
    }, 500);

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [content, loaded, slug]);

  const copyText = async () => {
    await navigator.clipboard.writeText(content);
    setCopied("text");
    setTimeout(() => setCopied(null), 1500);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied("link");
    setTimeout(() => setCopied(null), 1500);
  };

  const clearText = () => {
    setContent("");
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] min-h-[480px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 shadow-2xl shadow-black/20">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-zinc-500">Note</span>
          <span className="max-w-[140px] truncate text-sm font-bold text-white sm:max-w-xs">{slug || "Loading"}</span>
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${status === "Error" ? "text-red-400" : status === "Saving..." ? "text-amber-400" : "text-emerald-400"}`}>
            {(status === "Saved") && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
            {status === "Saving..." && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />}
            {status}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={copyText} disabled={!loaded} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-2.5 text-xs font-bold text-zinc-300 transition hover:bg-white/5 hover:text-white disabled:opacity-40 sm:px-3">
            {copied === "text" ? <Check size={15} /> : <Copy size={15} />}
            <span className="hidden sm:inline">{copied === "text" ? "Copied" : "Copy Text"}</span>
          </button>
          <button type="button" onClick={copyLink} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-2.5 text-xs font-bold text-zinc-300 transition hover:bg-white/5 hover:text-white sm:px-3">
            {copied === "link" ? <Check size={15} /> : <Link2 size={15} />}
            <span className="hidden sm:inline">{copied === "link" ? "Copied" : "Copy Link"}</span>
          </button>
          <button type="button" onClick={clearText} disabled={!loaded || content.length === 0} className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-400/15 px-2.5 text-xs font-bold text-red-300 transition hover:border-red-400/30 hover:bg-red-500/10 disabled:opacity-40 sm:px-3">
            <Trash2 size={15} />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </header>

      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        disabled={!loaded}
        spellCheck={false}
        aria-label="Shared note text"
        placeholder="Start typing..."
        className="h-full w-full flex-1 resize-none border-0 bg-transparent p-5 font-mono text-[15px] leading-7 text-zinc-100 outline-none placeholder:text-zinc-700 sm:p-7 sm:text-base"
      />
    </div>
  );
}
