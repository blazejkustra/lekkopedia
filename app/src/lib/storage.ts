export function readStored(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return;
  }
}

export function readStoredNumber(key: string) {
  const value = Number(readStored(key));
  return Number.isFinite(value) ? value : 0;
}
