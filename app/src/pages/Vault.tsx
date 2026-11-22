import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { useLoreList } from "../data/lore.ts";
import { useVaultApproved, useVaultSubmit } from "../data/content.ts";
import type { VaultItem, VaultKind } from "../data/types.ts";
import { formatDate } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

const KIND_LABELS: Record<VaultKind, string> = { meme: "Mem", fanart: "Fan-art" };
const FILTERS: Array<{ value: VaultKind | null; label: string }> = [
  { value: null, label: "Wszystko" },
  { value: "meme", label: "Memy" },
  { value: "fanart", label: "Fan-arty" },
];

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

function fileProblem(file: File) {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Przyjmujemy PNG, JPG, WebP i GIF.";
  }
  if (file.size > MAX_BYTES) {
    return "Plik ma ponad 5 MB. Zmniejsz go i spróbuj jeszcze raz.";
  }
  return null;
}

function usePreviewUrl(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url;
}

function hasImage(item: VaultItem): item is VaultItem & { url: string } {
  return item.url !== null;
}

function Gallery({ items }: { items: VaultItem[] }) {
  return (
    <ul className="vault-gallery">
      {items.filter(hasImage).map((item) => (
        <li key={item._id}>
          <figure>
            <img src={item.url} alt={item.title} loading="lazy" />
            <figcaption>
              <span className="row-title">{item.title}</span>
              <span className="row-meta">
                {KIND_LABELS[item.kind]}
                {item.author && ` · ${item.author}`} · {formatDate(new Date(item.createdAt).toISOString().slice(0, 10))}
              </span>
              {item.loreSlug && <Link href={paths.loreEntry(item.loreSlug)}>hasło w Lekkopedii</Link>}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

function DropZone({ file, onFile }: { file: File | null; onFile: (file: File) => void }) {
  const preview = usePreviewUrl(file);
  const [dragging, setDragging] = useState(false);
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) {
      onFile(dropped);
    }
  };
  return (
    <label
      className={dragging ? "dropzone is-dragging" : "dropzone"}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) {
            onFile(picked);
          }
        }}
      />
      {preview ? <img src={preview} alt="Podgląd wybranego obrazka" /> : <span>Przeciągnij obrazek albo kliknij, żeby wybrać. Do 5 MB.</span>}
    </label>
  );
}

function UploadForm() {
  const submit = useVaultSubmit();
  const lore = useLoreList("joke");
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<VaultKind>("meme");
  const [author, setAuthor] = useState("");
  const [loreSlug, setLoreSlug] = useState("");
  const [rights, setRights] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const pickFile = (picked: File) => {
    const problem = fileProblem(picked);
    setStatus(problem ? { kind: "error", message: problem } : { kind: "idle" });
    setFile(problem ? null : picked);
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      return;
    }
    setStatus({ kind: "sending" });
    try {
      await submit({ file, title: title.trim(), kind, author: author.trim() || undefined, loreSlug: loreSlug || undefined });
      setStatus({ kind: "sent" });
      setFile(null);
      setTitle("");
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "Coś poszło nie tak." });
    }
  };

  const ready = file !== null && title.trim().length >= 3 && rights && status.kind !== "sending";
  return (
    <form className="vault-form" onSubmit={(event) => void send(event)}>
      <h2>Dorzuć coś do skarbca</h2>
      <p className="dim">Każde zgłoszenie oglądamy przed publikacją. Widać tylko zatwierdzone.</p>
      <DropZone file={file} onFile={pickFile} />
      <label className="field">
        <span>Tytuł</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="Na przykład: Pani Kasia w 2026" required />
      </label>
      <fieldset className="field">
        <legend>Rodzaj</legend>
        <div className="segmented">
          {(Object.keys(KIND_LABELS) as VaultKind[]).map((option) => (
            <button key={option} type="button" aria-pressed={kind === option} onClick={() => setKind(option)}>
              {KIND_LABELS[option]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Podpis autora (opcjonalnie)</span>
        <input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={40} placeholder="nick albo imię" />
      </label>
      <label className="field">
        <span>Hasło z Lekkopedii (opcjonalnie)</span>
        <select value={loreSlug} onChange={(event) => setLoreSlug(event.target.value)}>
          <option value="">bez hasła</option>
          {(lore ?? []).map((entry) => (
            <option key={entry.slug} value={entry.slug}>
              {entry.name}
            </option>
          ))}
        </select>
      </label>
      <label className="check">
        <input type="checkbox" checked={rights} onChange={(event) => setRights(event.target.checked)} />
        To moja praca albo mam zgodę autora na publikację.
      </label>
      <button type="submit" className="button-primary" disabled={!ready}>
        {status.kind === "sending" ? "Wysyłam…" : "Wyślij do moderacji"}
      </button>
      {status.kind === "sent" && <p className="notice">Dzięki. Pojawi się, kiedy ktoś je zatwierdzi.</p>}
      {status.kind === "error" && <p className="notice notice-error">{status.message}</p>}
    </form>
  );
}

export function Vault() {
  const [filter, setFilter] = useState<VaultKind | null>(null);
  const items = useVaultApproved(filter);
  return (
    <div className="page page-vault">
      <div className="vault-head">
        <h1>Skarbiec</h1>
        <p className="lead">Memy i fan-arty od widzów. Pani Kasia w każdej możliwej formie mile widziana.</p>
      </div>
      <div className="vault-layout">
        <section className="vault-items">
          <div className="segmented" role="tablist">
            {FILTERS.map((option) => (
              <button key={option.label} type="button" role="tab" aria-selected={filter === option.value} onClick={() => setFilter(option.value)}>
                {option.label}
              </button>
            ))}
          </div>
          {items && items.length > 0 ? (
            <Gallery items={items} />
          ) : (
            <ChlopaNieMa title="Na razie pusto. Chłopa nie ma.">
              <p>Skarbiec czeka na pierwszy mem. Może twój?</p>
            </ChlopaNieMa>
          )}
        </section>
        <UploadForm />
      </div>
    </div>
  );
}
