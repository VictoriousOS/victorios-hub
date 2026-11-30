// Global themes (Plasma look-and-feel packages): list them with their previews, and apply one
// for the person using the hub (no administrator needed). For the Victorious themes the
// package metadata also names a Kvantum style and wallpaper, applied with it.
import { execFile } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import type { ThemeInfo } from "../shared/types";

const DIRS = [
  path.join(os.homedir(), ".local/share/plasma/look-and-feel"),
  "/usr/share/plasma/look-and-feel",
];

interface Pkg extends ThemeInfo {
  dir: string;
  kvantum?: string;
  wallpaper?: string;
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
        const previews = path.join(dir, e, "contents/previews");
        out.push({
          id,
          name: m.KPlugin?.Name ?? id,
          description: m.KPlugin?.Description ?? "",
          victorios: id.startsWith("org.victorios."),
          preview: null,
          current: false,
          dir: path.join(dir, e),
          kvantum: m["X-VictoriOS-Kvantum"],
          wallpaper: m["X-VictoriOS-Wallpaper"],
          previewFile: ["preview.png", "fullscreenpreview.jpg"].map((p) => path.join(previews, p)).find((p) => fs.existsSync(p)),
        } as Pkg & { previewFile?: string });
      } catch {
        // a broken package: skip it
      }
    }
  }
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
    // Plasma's own Breeze themes stay in System Settings; the hub shows the Windows-style ones
    .filter((t) => t.victorios || t.id.startsWith("com.github.yeyushengfan258."))
    .map((t) => {
      const file = (t as Pkg & { previewFile?: string }).previewFile;
      return { id: t.id, name: t.name, description: t.description, victorios: t.victorios,
               preview: file ? dataUrl(file) : null, current: t.id === cur };
    })
    .sort((a, b) => Number(b.victorios) - Number(a.victorios) || a.name.localeCompare(b.name));
}

export async function applyTheme(id: string) {
  const t = scan().find((x) => x.id === id);
  if (!t) throw new Error(`no theme ${id}`);
  await run("plasma-apply-lookandfeel", ["--apply", id]);
  if (t.kvantum) {
    const conf = path.join(os.homedir(), ".config/Kvantum/kvantum.kvconfig");
    fs.mkdirSync(path.dirname(conf), { recursive: true });
    await run("kwriteconfig6", ["--file", conf, "--group", "General", "--key", "theme", t.kvantum]);
  }
  if (t.wallpaper && fs.existsSync(t.wallpaper)) {
    await run("plasma-apply-wallpaperimage", [t.wallpaper]);
  }
}
