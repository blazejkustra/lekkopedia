import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { clientKey } from "../data/content.ts";
import { Link, paths } from "../lib/router.tsx";

const MAX_TEXT = 2000;
const MIN_TEXT = 5;

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const known = message.match(/Uncaught Error: (.*?)(\n|$)/)?.[1];
  return known ?? "Nie udało się wysłać. Spróbuj za chwilę.";
}

function readablePath(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function safeReturnPath(from: string) {
  return from.startsWith("/") && !from.startsWith("//") ? from : paths.home();
}

function Sent({ from, onAnother }: { from: string; onAnother: () => void }) {
  return (
    <div className="feedback-sent">
      <h2>Dzięki, dotarło.</h2>
      <p>Każde zgłoszenie czytamy. Jeśli podałeś kontakt, odezwiemy się, gdy coś poprawimy.</p>
      <div className="actions">
        <Link className="button-primary" href={safeReturnPath(from)}>
          Wróć tam, gdzie byłeś
        </Link>
        <button type="button" className="button-secondary" onClick={onAnother}>
          Zgłoś coś jeszcze
        </button>
      </div>
    </div>
  );
}

export function Feedback({ initialText, from }: { initialText: string; from: string }) {
  const submit = useMutation(api.feedback.submit);
  const [text, setText] = useState(initialText);
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setStatus({ kind: "sending" });
    try {
      await submit({ clientKey: clientKey(), text, contact: contact.trim() || undefined, path: from || "/", website: website || undefined });
      setStatus({ kind: "sent" });
    } catch (error) {
      setStatus({ kind: "error", message: errorMessage(error) });
    }
  };

  const startOver = () => {
    setText("");
    setStatus({ kind: "idle" });
  };

  const ready = text.trim().length >= MIN_TEXT && status.kind !== "sending";
  return (
    <div className="page page-narrow">
      <h1>Zgłoś uwagę</h1>
      <p className="lead">Coś nie działa, czegoś nie da się znaleźć albo w transkrypcji jest bzdura? Napisz, poprawimy.</p>
      {status.kind === "sent" ? (
        <Sent from={from} onAnother={startOver} />
      ) : (
        <form className="form feedback-form" onSubmit={(event) => void send(event)}>
          <label className="field">
            <span className="field-label">Co się stało?</span>
            <textarea
              className="input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={MAX_TEXT}
              rows={6}
              placeholder="Na przykład: szukam frazy, która padła w odcinku o kamperze, a wyszukiwarka jej nie znajduje."
              required
            />
          </label>
          <label className="field">
            <span className="field-label">
              Kontakt, jeśli chcesz odpowiedzi <span className="field-optional">(opcjonalnie)</span>
            </span>
            <input className="input" value={contact} onChange={(event) => setContact(event.target.value)} maxLength={120} placeholder="e-mail albo nick" />
          </label>
          <label className="feedback-trap" aria-hidden="true">
            Strona
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
          </label>
          {from && <p className="meta">Wysyłasz ze strony {readablePath(from)}</p>}
          <button type="submit" className="button-primary" disabled={!ready}>
            {status.kind === "sending" ? "Wysyłam…" : "Wyślij"}
          </button>
          {status.kind === "error" && (
            <p className="form-error" role="alert">
              {status.message}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
