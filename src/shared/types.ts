// What `victorios-features list --json` prints, and the messages between the main process
// and the page (src/main/preload.ts exposes them as window.hub).

export type Status = "on" | "off" | "partial";

export interface Group {
  id: string;
  name: string;
  description: string;
}

/** A part of a feature (advanced mode): one package, app, repository or setup script. */
export interface Component {
  id: string;                 // "apt:<package>", "deb:<package>", "flatpak:<app>", "script", "repo"
  kind: "apt" | "deb" | "flatpak" | "script" | "repo";
  name: string;
  detail: string;             // where it comes from
  status: "on" | "off";
  ours: boolean;              // added by the feature (so it may be removed by it)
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
  available: boolean;   // false: this computer lacks the hardware it is for
  needs: string[];      // features turned on with it
  status: Status;
  pending: "on" | "off" | null;
  components: Component[];
}

/** A global theme (Plasma look-and-feel package) the hub offers. */
export interface ThemeInfo {
  id: string;
  name: string;
  description: string;
  victorios: boolean;        // one of VictoriOS's own (Victorious) themes
  preview: string | null;    // data: URL
  current: boolean;          // this theme, or its other (light/dark) version, is the one in use
  mode: "light" | "dark";
  /** the theme's other version (dark for a light theme, light for a dark one), if it has one */
  other: string | null;
}

/** Light or dark: the version of the current theme in use, and whether it has the other. */
export interface ThemeMode {
  mode: "light" | "dark";
  theme: string;             // the current theme's name
  canSwitch: boolean;
}

export interface Catalog {
  groups: Group[];
  features: Feature[];
  queue?: string[];           // changes waiting for the internet ("id", "id@part+part", "-id")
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
  /** ["steam", "-wine", "steam@apt:steam-devices", ...]: turn on, or off with a leading "-";
   *  "@part+part" limits a change to parts of the feature. */
  apply(changes: string[]): Promise<ApplyResult>;
  /** Carry out the queue now (victorios-features apply-pending). */
  retryQueue(): Promise<ApplyResult>;
  unqueue(id: string): Promise<void>;
  onProgress(cb: (p: Progress) => void): () => void;
  /** Every output line of the changes being made (advanced mode's log). */
  onLog(cb: (line: string) => void): () => void;
  restart(): Promise<void>;
  openDiscover(): void;
  listThemes(): Promise<ThemeInfo[]>;
  applyTheme(id: string): Promise<void>;
  themeMode(): Promise<ThemeMode>;
  setThemeMode(mode: "light" | "dark"): Promise<ThemeMode>;
  /** The installed version of each of these Debian packages (absent: not installed). */
  packages(names: string[]): Promise<Record<string, string>>;
  close(): void;
}
