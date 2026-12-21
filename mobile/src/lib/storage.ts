import Storage from "expo-sqlite/kv-store";

export function readStored(key: string) {
  return Storage.getItemSync(key);
}

export function writeStored(key: string, value: string) {
  Storage.setItemSync(key, value);
}

export function readStoredNumber(key: string) {
  const value = Number(readStored(key));
  return Number.isFinite(value) ? value : 0;
}
