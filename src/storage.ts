const prefix = "sharing-is-cooking:";
export function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(prefix + key) || "null");
  } catch {
    return null;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function preferred() {
  const n = read("people");
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 100
    ? n
    : 0;
}
