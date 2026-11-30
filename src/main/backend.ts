// The hub's only way to change the system: the victorios-features command (from the
// victorios-features package), run through pkexec for changes. --demo swaps in sample
// data and simulated progress, for development on any OS and for the screenshot test.
import { execFile, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import type { ApplyResult, Catalog, Progress } from "../shared/types";

const CLI = "victorios-features";

export interface Backend {
  list(): Promise<Catalog>;
  apply(changes: string[], progress: (p: Progress) => void): Promise<ApplyResult>;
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

  apply(changes, progress) {
    return new Promise((resolve) => {
      const result: ApplyResult = { ok: false, cancelled: false, queued: [], failed: [] };
      const child = spawn("pkexec", [CLI, "apply", "--queue-offline", ...changes], {
        stdio: ["ignore", "pipe", "pipe"],
      });
      let buf = "";
      let started = false;
      let stderr = "";
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk: string) => {
        buf += chunk;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith("@ ")) started = true;
          parseLine(line, result, progress);
        }
      });
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (c: string) => (stderr += c));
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
    async apply(changes, progress) {
      const steps = ["Preparing", "Downloading packages", "Installing packages", "Setting up", "Done"];
      for (const ch of changes) {
        const id = ch.replace(/^-/, "");
        const off = ch.startsWith("-");
        for (let i = 0; i < steps.length; i++) {
          progress({ id, percent: Math.round((i / (steps.length - 1)) * 100), text: off && i < 4 ? "Removing" : steps[i] });
          await sleep(350);
        }
        catalog = {
          ...catalog,
          features: catalog.features.map((f) => (f.id === id ? { ...f, status: off ? "off" : "on", pending: null } : f)),
        };
      }
      return { ok: true, cancelled: false, queued: [], failed: [] };
    },
  };
}
