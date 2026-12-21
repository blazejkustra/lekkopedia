import { readStored, writeStored } from "./storage";

const RULES_ACCEPTED = "skarbiec-zasady-zaakceptowane";

export function rulesAccepted() {
  return readStored(RULES_ACCEPTED) === "1";
}

export function acceptRules() {
  writeStored(RULES_ACCEPTED, "1");
}
