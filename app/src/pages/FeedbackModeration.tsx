import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { formatDate } from "../lib/format.ts";
import { Link } from "../lib/router.tsx";

type FeedbackStatus = "new" | "done";

type FeedbackItem = {
  _id: Id<"feedback">;
  text: string;
  contact?: string;
  path: string;
  status: FeedbackStatus;
  createdAt: number;
};

function itemDate(createdAt: number) {
  const date = new Date(createdAt);
  return `${formatDate(date.toISOString().slice(0, 10))}, ${date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })}`;
}

function readablePath(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function isInternal(path: string) {
  return path.startsWith("/") && !path.startsWith("//");
}

export function useNewFeedbackCount(secret: string) {
  return useQuery(api.feedback.list, { secret, status: "new" })?.length;
}

function FeedbackCard({ item, secret }: { item: FeedbackItem; secret: string }) {
  const setStatus = useMutation(api.feedback.setStatus);
  const remove = useMutation(api.feedback.remove);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };
  const toggle = () => run(() => setStatus({ secret, id: item._id, status: item.status === "new" ? "done" : "new" }));
  const destroy = () => {
    if (window.confirm("Usunąć to zgłoszenie na stałe?")) {
      void run(() => remove({ secret, id: item._id }));
    }
  };
  return (
    <li className="feedback-item">
      <p className="feedback-text">{item.text}</p>
      <p className="row-meta">
        {itemDate(item.createdAt)} · {item.contact ? `kontakt: ${item.contact}` : "bez kontaktu"}
      </p>
      <p className="row-meta">
        Ze strony: {isInternal(item.path) ? <Link href={item.path}>{readablePath(item.path)}</Link> : item.path}
      </p>
      <div className="moderation-actions">
        <button type="button" className="button-primary" disabled={busy} onClick={() => void toggle()}>
          {item.status === "new" ? "Załatwione" : "Przywróć jako nowe"}
        </button>
        <button type="button" className="button-danger" disabled={busy} onClick={destroy}>
          Usuń
        </button>
      </div>
    </li>
  );
}

export function FeedbackList({ secret }: { secret: string }) {
  const [status, setStatus] = useState<FeedbackStatus>("new");
  const shown = useQuery(api.feedback.list, { secret, status });
  return (
    <>
      <div className="segmented feedback-status" role="tablist" aria-label="Status zgłoszeń">
        <button type="button" role="tab" aria-selected={status === "new"} onClick={() => setStatus("new")}>
          Nowe
        </button>
        <button type="button" role="tab" aria-selected={status === "done"} onClick={() => setStatus("done")}>
          Załatwione
        </button>
      </div>
      {!shown && <p className="dim">wczytywanie…</p>}
      {shown && shown.length === 0 && <p className="notice">{status === "new" ? "Nic nowego. Widzowie są zadowoleni." : "Nic jeszcze nie załatwiono."}</p>}
      {shown && shown.length > 0 && (
        <ul className="feedback-list">
          {shown.map((item) => (
            <FeedbackCard key={item._id} item={item} secret={secret} />
          ))}
        </ul>
      )}
    </>
  );
}
