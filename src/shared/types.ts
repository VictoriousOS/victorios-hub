// What `victorios-features list --json` prints, and the messages between the main process
// and the page (src/main/preload.ts exposes them as window.hub).

export type Status = "on" | "off" | "partial";

export interface Group {
  id: string;
  name: string;
  description: string;
}

export interface Feature {
  id: string;
  group: string;
  group_name: string;
  name: string;
  description: string;
  default: boolean;
  removable: boolean;
  restart: boolean;
  status: Status;
  pending: "on" | "off" | null;
}

export interface Catalog {
  groups: Group[];
  features: Feature[];
}

/** One "@ <feature> <percent> <text>" line; percent -1 means that feature failed. */
export interface Progress {
  id: string;
  percent: number;
  text: string;
}

export interface ApplyResult {
  ok: boolean;
  cancelled: boolean;   // the permission prompt was dismissed
  queued: string[];     // waiting for an internet connection
  failed: { id: string; text: string }[];
}

export interface HubApi {
  welcome: boolean;
  demo: boolean;
  list(): Promise<Catalog>;
  /** ["steam", "-wine", ...]: turn on, or off with a leading "-". */
  apply(changes: string[]): Promise<ApplyResult>;
  onProgress(cb: (p: Progress) => void): () => void;
  restart(): Promise<void>;
  close(): void;
}
