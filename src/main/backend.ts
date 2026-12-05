// The hub's only way to change the system: the victorios-features command (from the
// victorios-features package), run through pkexec for changes. --demo swaps in sample
// data and simulated progress, for development on any OS and for the screenshot test.
import { execFile, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import type { ApplyResult, Catalog, Progress, ThemeInfo } from "../shared/types";

const CLI = "victorios-features";

export type Log = (line: string) => void;

export interface Backend {
  list(): Promise<Catalog>;
  apply(changes: string[], progress: (p: Progress) => void, log?: Log): Promise<ApplyResult>;
  retryQueue(progress: (p: Progress) => void, log?: Log): Promise<ApplyResult>;
  unqueue(id: string): Promise<void>;
}

/** Parse one line of victorios-features output into the result being built. */
export function parseLine(line: string, result: ApplyResult, progress: (p: Progress) => void) {
  if (line.endsWith("; queued")) {
    result.queued.push(line.split(":")[0]);
    return;
  }
  if (!line.startsWith("@ ")) return;
  const [, id, pct, ...rest] = line.split(" ");
  const p: Progress = { id, percent: Number.parseInt(pct, 10) || 0, text: rest.join(" ") };
  if (p.percent < 0) result.failed.push({ id, text: p.text });
  progress(p);
}

/** Run `pkexec victorios-features <args>`, streaming progress and every output line. */
function privileged(args: string[], progress: (p: Progress) => void, log: Log = () => undefined) {
  return new Promise<ApplyResult>((resolve) => {
    const result: ApplyResult = { ok: false, cancelled: false, queued: [], failed: [] };
    const child = spawn("pkexec", [CLI, ...args], { stdio: ["ignore", "pipe", "pipe"] });
    let started = false;
    let stderr = "";
    const lines = (stream: NodeJS.ReadableStream, onLine: (l: string) => void) => {
      let buf = "";
      stream.setEncoding("utf8");
      stream.on("data", (chunk: string) => {
        buf += chunk;
        const parts = buf.split("\n");
        buf = parts.pop() ?? "";
        parts.forEach(onLine);
      });
    };
    lines(child.stdout, (line) => {
      if (line.startsWith("@ ")) started = true;
      else log(line);
      parseLine(line, result, progress);
    });
    lines(child.stderr, (line) => {
      stderr += line + "\n";
      log(line);
    });
    child.on("error", (e) => {
      result.failed.push({ id: "", text: e.message });
      resolve(result);
    });
    child.on("close", (code) => {
      // pkexec: 126 = the prompt was dismissed, 127 = not authorized
      if ((code === 126 || code === 127) && !started) result.cancelled = true;
      else if (code !== 0 && result.failed.length === 0) {
        const last = stderr.trim().split("\n").pop();
        result.failed.push({ id: "", text: last || `exit code ${code}` });
      }
      result.ok = code === 0 && result.failed.length === 0;
      resolve(result);
    });
  });
}

export const systemBackend: Backend = {
  list() {
    return new Promise((resolve, reject) => {
      execFile(CLI, ["list", "--json"], { maxBuffer: 8 << 20, timeout: 120_000 }, (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr.trim() || err.message));
        try {
          resolve(JSON.parse(stdout) as Catalog);
        } catch (e) {
          reject(e);
        }
      });
    });
  },
  apply: (changes, progress, log) => privileged(["apply", "--queue-offline", ...changes], progress, log),
  retryQueue: (progress, log) => privileged(["apply-pending"], progress, log),
  async unqueue(id) {
    const r = await privileged(["unqueue", id], () => undefined);
    if (!r.ok && !r.cancelled) throw new Error(r.failed[0]?.text ?? "couldn't change the queue");
  },
};

/** Sample data (tests/demo-catalog.json) and fake progress. */
export function demoBackend(appRoot: string): Backend {
  const file = path.join(appRoot, "tests", "demo-catalog.json");
  let catalog: Catalog = JSON.parse(fs.readFileSync(file, "utf8"));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  return {
    async list() {
      await sleep(400);
      return structuredClone(catalog);
    },
    async apply(changes, progress, log = () => undefined) {
      const steps = ["Preparing", "Downloading packages", "Installing packages", "Setting up", "Done"];
      for (const ch of changes) {
        const off = ch.startsWith("-");
        const [id, partList] = ch.replace(/^-/, "").split("@");
        const parts = partList ? partList.split("+") : null;
        for (let i = 0; i < steps.length; i++) {
          progress({ id, percent: Math.round((i / (steps.length - 1)) * 100), text: off && i < 4 ? "Removing" : steps[i] });
          log(`+ ${off ? "apt-get purge -y" : "apt-get install -y"} ${(parts ?? [id]).join(" ")}   (demo, step ${i + 1})`);
          await sleep(350);
        }
        catalog = {
          ...catalog,
          features: catalog.features.map((f) => {
            if (f.id !== id) return f;
            const components = f.components.map((c) => (!parts || parts.includes(c.id)
              ? { ...c, status: off ? "off" as const : "on" as const, ours: !off } : c));
            const all = components.every((c) => c.status === "on");
            const none = components.every((c) => c.status === "off");
            return { ...f, components, pending: null, status: all ? "on" : none ? "off" : "partial" };
          }),
        };
      }
      return { ok: true, cancelled: false, queued: [], failed: [] };
    },
    async retryQueue(progress, log) {
      const q = catalog.queue ?? [];
      catalog = { ...catalog, queue: [] };
      return this.apply(q, progress, log);
    },
    async unqueue(id) {
      catalog = {
        ...catalog,
        queue: (catalog.queue ?? []).filter((t) => t.replace(/^-/, "").split("@")[0] !== id),
        features: catalog.features.map((f) => (f.id === id ? { ...f, pending: null } : f)),
      };
    },
  };
}

/** Sample themes (tests/demo-themes/*.jpg) for --demo. */
export function demoThemes(appRoot: string): ThemeInfo[] {
  const dir = path.join(appRoot, "tests", "demo-themes");
  const img = (n: string) => {
    try {
      return `data:image/jpeg;base64,${fs.readFileSync(path.join(dir, n)).toString("base64")}`;
    } catch {
      return null;
    }
  };
  return [
    { id: "org.victorios.ten", name: "Victorious Ten", description: "The Windows 10 look: a dark taskbar with light windows, in VictoriOS colors.", victorios: true, preview: img("ten.jpg"), current: true, mode: "light", other: "org.victorios.ten-dark" },
    { id: "org.victorios.eleven", name: "Victorious Eleven", description: "The Windows 11 look: light, rounded and airy.", victorios: true, preview: img("eleven.jpg"), current: false, mode: "light", other: "org.victorios.eleven-dark" },
    { id: "org.victorios.seven", name: "Victorious 7", description: "The Windows 7 look: glassy blue taskbar and window frames.", victorios: true, preview: img("seven.jpg"), current: false, mode: "light", other: null },
    { id: "com.github.yeyushengfan258.We10XOS-dark", name: "We10XOS-dark", description: "We10XOS-dark theme for kde plasma", victorios: false, preview: null, current: false, mode: "dark", other: null },
    { id: "com.github.yeyushengfan258.Win11OS-light", name: "Win11OS-light", description: "Win11OS-light theme for kde plasma", victorios: false, preview: null, current: false, mode: "light", other: "com.github.yeyushengfan258.Win11OS-dark" },
  ];
}

/** The installed version of each package (dpkg-query; packages it doesn't know are left out). */
export function installedPackages(names: string[]): Promise<Record<string, string>> {
  return new Promise((resolve) => {
    if (!names.length) return resolve({});
    execFile("dpkg-query", ["-W", "-f", "${Package}\t${Version}\t${db:Status-Status}\n", ...names], (_err, stdout) => {
      // dpkg-query exits 1 when some package is unknown, but still lists the others
      const found: Record<string, string> = {};
      for (const line of String(stdout ?? "").split("\n")) {
        const [pkg, version, status] = line.split("\t");
        if (pkg && version && status === "installed") found[pkg] = version;
      }
      resolve(found);
    });
  });
}

/** --demo: every package installed, at made-up versions. */
export function demoPackages(names: string[]): Promise<Record<string, string>> {
  return Promise.resolve(Object.fromEntries(names.map((n, i) => [n, `1.${i}.0`])));
}
