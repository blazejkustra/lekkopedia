import { Component, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { formatDate } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";
import { readStored, writeStored } from "../lib/storage.ts";
import { documentTitle } from "../lib/title.ts";
import { FeedbackList, useNewFeedbackCount } from "./FeedbackModeration.tsx";

const SECRET_KEY = "lekkopedia-skarbiec-admin";
const APPROVED_PAGE = 30;

type Tab = "pending" | "approved" | "feedback";
type Decision = "approved" | "rejected";

type ModerationItem = {
  _id: Id<"vaultItems">;
  url: string | null;
  title: string;
  kind: "meme" | "fanart";
  author?: string;
  createdAt: number;
  loreSlug?: string;
  videoId?: string;
};

const KIND_LABELS = { meme: "Mem", fanart: "Fan-art" };

function forgetSecret() {
  writeStored(SECRET_KEY, "");
}

function isWrongSecret(error: Error) {
  return /invalid admin secret|server error/i.test(error.message);
}

class SecretBoundary extends Component<{ onLogout: () => void; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }
    const message = isWrongSecret(this.state.error)
      ? "Serwer nie przyjął tego sekretu. Sprawdź, czy wklejasz sekret z właściwego środowiska."
      : "Nie udało się pobrać zgłoszeń. Spróbuj odświeżyć stronę.";
    return (
      <div className="moderation-error">
        <p className="form-error" role="alert">
          {message}
        </p>
        <button type="button" className="button-primary" onClick={this.props.onLogout}>
          Wpisz sekret jeszcze raz
        </button>
      </div>
    );
  }
}

function SecretForm({ onSubmit }: { onSubmit: (secret: string) => void }) {
  const [value, setValue] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim()) {
      onSubmit(value.trim());
    }
  };
  return (
    <form className="form moderation-login" onSubmit={submit}>
      <label className="field">
        <span className="field-label">Sekret administratora skarbca</span>
        <input className="input" type="password" autoComplete="current-password" value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      <button type="submit" className="button-primary" disabled={!value.trim()}>
        Zaloguj
      </button>
      <p className="meta">Sekret zostaje tylko w tej przeglądarce i sprawdza go serwer.</p>
    </form>
  );
}

function itemDate(createdAt: number) {
  const date = new Date(createdAt);
  return `${formatDate(date.toISOString().slice(0, 10))}, ${date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })}`;
}

function ItemDetails({ item }: { item: ModerationItem }) {
  return (
    <div className="moderation-details">
      <p className="row-title">{item.title}</p>
      <p className="row-meta">
        {KIND_LABELS[item.kind]}, autor: {item.author ?? "anonim"}, {itemDate(item.createdAt)}
      </p>
      {item.loreSlug && (
        <p className="row-meta">
          Hasło: <Link href={paths.loreEntry(item.loreSlug)}>{item.loreSlug}</Link>
        </p>
      )}
      {item.videoId && (
        <p className="row-meta">
          Odcinek: <Link href={paths.episode(item.videoId)}>{item.videoId}</Link>
        </p>
      )}
    </div>
  );
}

function useModerate(secret: string) {
  const moderate = useMutation(api.vault.moderate);
  const [busy, setBusy] = useState<string | null>(null);
  const decide = async (id: Id<"vaultItems">, decision: Decision) => {
    setBusy(id);
    try {
      await moderate({ secret, id, decision });
    } finally {
      setBusy(null);
    }
  };
  return { busy, decide };
}

function confirmRemoval(title: string) {
  return window.confirm(`Usunąć „${title}”? Plik zostanie skasowany.`);
}

function ItemCard({ item, actions }: { item: ModerationItem; actions: ReactNode }) {
  return (
    <li className="moderation-item">
      {item.url ? <img src={item.url} alt={item.title} loading="lazy" /> : <div className="moderation-missing">Brak pliku</div>}
      <ItemDetails item={item} />
      <div className="actions">{actions}</div>
    </li>
  );
}

function PendingList({ secret, onCount }: { secret: string; onCount: (count: number) => void }) {
  const items = useQuery(api.vault.pending, { secret });
  const { busy, decide } = useModerate(secret);
  useEffect(() => {
    if (items) {
      onCount(items.length);
    }
  }, [items, onCount]);
  if (!items) {
    return <p className="dim">wczytywanie…</p>;
  }
  if (items.length === 0) {
    return <p>Nic nie czeka na moderację.</p>;
  }
  const reject = (item: ModerationItem) => {
    if (confirmRemoval(item.title)) {
      void decide(item._id, "rejected");
    }
  };
  return (
    <ul className="rows">
      {items.map((item) => (
        <ItemCard
          key={item._id}
          item={item}
          actions={
            <>
              <button type="button" className="button-primary" disabled={busy === item._id} onClick={() => void decide(item._id, "approved")}>
                Zatwierdź
              </button>
              <button type="button" className="button-secondary" disabled={busy === item._id} onClick={() => reject(item)}>
                Odrzuć
              </button>
            </>
          }
        />
      ))}
    </ul>
  );
}

function ApprovedList({ secret }: { secret: string }) {
  const { results, status, loadMore } = usePaginatedQuery(api.vault.listApproved, {}, { initialNumItems: APPROVED_PAGE });
  const { busy, decide } = useModerate(secret);
  if (status === "LoadingFirstPage") {
    return <p className="dim">wczytywanie…</p>;
  }
  if (results.length === 0) {
    return <p>W galerii nic jeszcze nie ma.</p>;
  }
  const remove = (item: ModerationItem) => {
    if (confirmRemoval(item.title)) {
      void decide(item._id, "rejected");
    }
  };
  return (
    <>
      <ul className="rows">
        {results.map((item) => (
          <ItemCard
            key={item._id}
            item={item}
            actions={
              <button type="button" className="button-secondary" disabled={busy === item._id} onClick={() => remove(item)}>
                Usuń z galerii
              </button>
            }
          />
        ))}
      </ul>
      {status === "CanLoadMore" && (
        <button type="button" className="text-button load-more" onClick={() => loadMore(APPROVED_PAGE)}>
          Pokaż więcej
        </button>
      )}
    </>
  );
}

function usePendingTitle(count: number | null) {
  useEffect(() => {
    if (count !== null) {
      document.title = `(${count}) ${documentTitle("Moderacja skarbca")}`;
    }
  }, [count]);
}

function Moderation({ secret, onLogout }: { secret: string; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("pending");
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const feedbackCount = useNewFeedbackCount(secret);
  usePendingTitle(pendingCount);
  return (
    <>
      <p className="moderation-count">
        <strong>{pendingCount ?? "…"}</strong> {pendingCount === 1 ? "zgłoszenie czeka" : "zgłoszeń czeka"} na decyzję
        <button type="button" className="text-button" onClick={onLogout}>
          wyloguj
        </button>
      </p>
      <div className="tabs moderation-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "pending"} onClick={() => setTab("pending")}>
          Oczekujące{pendingCount !== null ? ` (${pendingCount})` : ""}
        </button>
        <button type="button" role="tab" aria-selected={tab === "approved"} onClick={() => setTab("approved")}>
          Opublikowane
        </button>
        <button type="button" role="tab" aria-selected={tab === "feedback"} onClick={() => setTab("feedback")}>
          Uwagi{feedbackCount !== undefined ? ` (${feedbackCount})` : ""}
        </button>
      </div>
      <div className={tab === "pending" ? undefined : "is-hidden"}>
        <PendingList secret={secret} onCount={setPendingCount} />
      </div>
      {tab === "approved" && <ApprovedList secret={secret} />}
      {tab === "feedback" && <FeedbackList secret={secret} />}
    </>
  );
}

export function VaultModeration() {
  const [secret, setSecret] = useState(() => readStored(SECRET_KEY) ?? "");
  const login = (value: string) => {
    writeStored(SECRET_KEY, value);
    setSecret(value);
  };
  const logout = () => {
    forgetSecret();
    setSecret("");
  };
  return (
    <div className="page page-narrow">
      <h1>Moderacja skarbca</h1>
      {secret ? (
        <SecretBoundary key={secret} onLogout={logout}>
          <Moderation secret={secret} onLogout={logout} />
        </SecretBoundary>
      ) : (
        <SecretForm onSubmit={login} />
      )}
    </div>
  );
}
