import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

const DATA_ROOT = join(import.meta.dirname, "..", "..", "data");
const INSERT_BATCH = 200;

type Table = "loreEntries" | "loreOccurrences" | "loreRedirects" | "people" | "personAppearances" | "timelineEvents" | "quotes" | "phrases" | "faq";
type Row = Record<string, unknown>;

type PersonFile = Row & { slug: string; description: string | null; appearances: Row[] };

function readData<T>(name: string): T {
  return JSON.parse(readFileSync(join(DATA_ROOT, name), "utf-8")) as T;
}

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} in app/.env.local`);
  }
  return value;
}

function withoutNulls(row: Row) {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null && value !== undefined));
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function peopleRows(people: PersonFile[]) {
  const persons = people.map(({ appearances, ...person }) => withoutNulls(person));
  const appearances = people.flatMap((person) =>
    person.appearances.map((appearance) => ({ ...appearance, personSlug: person.slug })),
  );
  return { persons, appearances };
}

function quoteRows(quotes: Row[]) {
  return quotes.map((quote) => ({ ...quote, rand: Math.random() }));
}

function faqRows(faq: Row[]) {
  return faq.map((entry, order) => ({ ...entry, order }));
}

class DerivedImporter {
  client: ConvexHttpClient;
  secret: string;
  only: Set<string>;

  constructor(client: ConvexHttpClient, secret: string, only: string[]) {
    this.client = client;
    this.secret = secret;
    this.only = new Set(only);
  }

  async replace(table: Table, rows: Row[]) {
    if (this.only.size > 0 && !this.only.has(table)) {
      return;
    }
    let deleted = 1;
    while (deleted > 0) {
      const result = await this.client.mutation(api.importer.clearTable, { secret: this.secret, table });
      deleted = result.deleted;
    }
    for (const batch of chunk(rows, INSERT_BATCH)) {
      await this.client.mutation(api.importer.insertRows, { secret: this.secret, table, rows: batch });
    }
    console.log(`${table}: ${rows.length} rows`);
  }
}

async function main() {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL"));
  const importer = new DerivedImporter(client, requireEnv("IMPORT_SECRET"), process.argv.slice(2));

  const lore = readData<{ entries: Row[]; occurrences: Row[]; redirects: Row[] }>("lore.json");
  const { persons, appearances } = peopleRows(readData<PersonFile[]>("people.json"));

  await importer.replace("loreEntries", lore.entries);
  await importer.replace("loreOccurrences", lore.occurrences);
  await importer.replace("loreRedirects", lore.redirects);
  await importer.replace("people", persons);
  await importer.replace("personAppearances", appearances);
  await importer.replace("timelineEvents", readData<Row[]>("timeline.json"));
  await importer.replace("quotes", quoteRows(readData<Row[]>("quotes.json")));
  await importer.replace("phrases", readData<Row[]>("phrases.json"));
  await importer.replace("faq", faqRows(readData<Row[]>("faq.json")));
}

await main();
