// Global themes (Plasma look-and-feel packages): list them with their previews, and apply one
// for the person using the hub (no administrator needed). For the Victorious themes the
// package metadata also names a Kvantum style and wallpaper, applied with it.
// Light and dark: a Victorious theme names its other version in its metadata
// (X-VictoriOS-Light / -Dark); the community themes pair by their -light / -dark ids. The
// grid shows each Victorious theme once; the Light/Dark switch picks the version.
import { execFile } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import type { ThemeInfo, ThemeMode } from "../shared/types";

const DIRS = [
  path.join(os.homedir(), ".local/share/plasma/look-and-feel"),
  "/usr/share/plasma/look-and-feel",
];

interface Pkg extends ThemeInfo {
  dir: string;
  kvantum?: string;
  wallpaper?: string;
  previewFile?: string;
}

/** The id of the theme's other version, by metadata or by a -light/-dark id. */
function otherVersion(id: string, mode: string, meta: Record<string, unknown>, ids: Set<string>): string | null {
  const named = meta[mode === "dark" ? "X-VictoriOS-Light" : "X-VictoriOS-Dark"];
  if (typeof named === "string" && ids.has(named)) return named;
  const swap = mode === "dark" ? id.replace(/-dark$/i, "-light") : id.replace(/-light$/i, "-dark");
  return swap !== id && ids.has(swap) ? swap : null;
}

function run(cmd: string, args: string[]) {
  return new Promise<string>((resolve, reject) =>
    execFile(cmd, args, { timeout: 120_000 }, (err, stdout, stderr) =>
      err ? reject(new Error((stderr || err.message).trim())) : resolve(stdout.trim())));
}

function dataUrl(file: string) {
  try {
    const ext = path.extname(file).slice(1).replace("jpg", "jpeg");
    return `data:image/${ext};base64,${fs.readFileSync(file).toString("base64")}`;
  } catch {
    return null;
  }
}

function scan(): Pkg[] {
  const seen = new Set<string>();
  const out: Pkg[] = [];
  const metas = new Map<string, Record<string, unknown>>();
  for (const dir of DIRS) {
    let entries: string[] = [];
    try { entries = fs.readdirSync(dir); } catch { continue; }
    for (const e of entries) {
      const meta = path.join(dir, e, "metadata.json");
      if (!fs.existsSync(meta)) continue;
      try {
        const m = JSON.parse(fs.readFileSync(meta, "utf8"));
        const id: string = m.KPlugin?.Id ?? e;
        if (seen.has(id)) continue;
        seen.add(id);
        metas.set(id, m);
        const previews = path.join(dir, e, "contents/previews");
        out.push({
          id,
          name: m.KPlugin?.Name ?? id,
          description: m.KPlugin?.Description ?? "",
          victorios: id.startsWith("org.victorios."),
          preview: null,
          current: false,
          mode: m["X-VictoriOS-Mode"] === "dark" || (!m["X-VictoriOS-Mode"] && /dark$/i.test(id)) ? "dark" : "light",
          other: null,
          dir: path.join(dir, e),
          kvantum: m["X-VictoriOS-Kvantum"],
          wallpaper: m["X-VictoriOS-Wallpaper"],
          previewFile: ["preview.png", "fullscreenpreview.jpg"].map((p) => path.join(previews, p)).find((p) => fs.existsSync(p)),
        });
      } catch {
        // a broken package: skip it
      }
    }
  }
  for (const p of out) p.other = otherVersion(p.id, p.mode, metas.get(p.id) ?? {}, seen);
  return out;
}

async function currentId() {
  try {
    return await run("kreadconfig6", ["--file", "kdeglobals", "--group", "KDE", "--key", "LookAndFeelPackage"]);
  } catch {
    return "";
  }
}

export async function listThemes(): Promise<ThemeInfo[]> {
  const cur = await currentId();
  return scan()
    // Plasma's own Breeze themes stay in System Settings; the hub shows the Windows-style ones,
    // and a Victorious theme's dark version through the Light/Dark switch
    .filter((t) => t.victorios || t.id.startsWith("com.github.yeyushengfan258."))
    .filter((t) => !(t.victorios && t.mode === "dark" && t.other))
    .map((t) => ({
      id: t.id, name: t.name, description: t.description, victorios: t.victorios,
      preview: t.previewFile ? dataUrl(t.previewFile) : null,
      current: t.id === cur || (t.victorios && t.other === cur),
      mode: t.mode, other: t.other,
    }))
    .sort((a, b) => Number(b.victorios) - Number(a.victorios) || a.name.localeCompare(b.name));
}

export async function applyTheme(id: string, { wallpaper = true } = {}) {
  const t = scan().find((x) => x.id === id);
  if (!t) throw new Error(`no theme ${id}`);
  await run("plasma-apply-lookandfeel", ["--apply", id]);
  if (t.kvantum) {
    const conf = path.join(os.homedir(), ".config/Kvantum/kvantum.kvconfig");
    fs.mkdirSync(path.dirname(conf), { recursive: true });
    await run("kwriteconfig6", ["--file", conf, "--group", "General", "--key", "theme", t.kvantum]);
  }
  if (wallpaper && t.wallpaper && fs.existsSync(t.wallpaper)) {
    await run("plasma-apply-wallpaperimage", [t.wallpaper]);
  }
}

export async function themeMode(): Promise<ThemeMode> {
  const cur = await currentId();
  const t = scan().find((x) => x.id === cur);
  if (!t) return { mode: "light", theme: cur, canSwitch: false };
  return { mode: t.mode, theme: t.name, canSwitch: t.other !== null };
}

/** The light or dark version of the current theme; its wallpaper and desktop stay as they are. */
export async function setThemeMode(mode: "light" | "dark"): Promise<ThemeMode> {
  const cur = await currentId();
  const t = scan().find((x) => x.id === cur);
  if (!t) throw new Error("No global theme is applied: pick one below first.");
  if (t.mode !== mode) {
    if (!t.other) throw new Error(`${t.name} has no ${mode} version.`);
    await applyTheme(t.other, { wallpaper: false });
  }
  return themeMode();
}
