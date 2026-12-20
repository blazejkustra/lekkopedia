import * as Crypto from "expo-crypto";
import { readStored, writeStored } from "./storage";

const CLIENT_KEY = "lekkopedia-skarbiec-klucz";

export function clientKey() {
  const stored = readStored(CLIENT_KEY);
  if (stored) {
    return stored;
  }
  const created = Crypto.randomUUID();
  writeStored(CLIENT_KEY, created);
  return created;
}
