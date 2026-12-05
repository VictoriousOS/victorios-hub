// VictoriOS Hub: the Electron main process.
//
//   victorios-hub              the hub
//   victorios-hub --welcome    the same, as the welcome screen shown at first logon
//   victorios-hub --demo       sample data and simulated changes (development, screenshots)
//   victorios-hub --demo --screenshot out.png [--welcome]
//                              render once, save a PNG, quit (the screenshot test);
//                              --page <group> opens a section first (e.g. themes, apps);
//                              --advanced starts in advanced mode
//
// The page has no Node access: it talks to this process only through the preload's
// window.hub API, and this process only runs `victorios-features` (via pkexec for changes).
import { app, BrowserWindow, ipcMain, nativeTheme, shell } from "electron";
import { execFile, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { demoBackend, demoPackages, demoThemes, installedPackages, systemBackend, type Backend } from "./backend";
import { applyTheme, listThemes, setThemeMode, themeMode } from "./themes";

const argv = process.argv.slice(1);
const flag = (name: string) => argv.includes(name);
const option = (name: string) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

const appRoot = path.join(__dirname, "..", "..", "..");
const demo = flag("--demo");
const welcome = flag("--welcome");
const screenshot = option("--screenshot");
const backend: Backend = demo ? demoBackend(appRoot) : systemBackend;

// Always dark (the celestial theme), so native scrollbars, menus and dialogs match.
nativeTheme.themeSource = "dark";
app.setName("VictoriOS Hub");
// One hub at a time: a second launch brings the first one forward.
if (!screenshot && !app.requestSingleInstanceLock()) app.quit();

let win: BrowserWindow | null = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 760,
    minHeight: 520,
    // Shown at once (the background colour hides the blank first moment): a hidden window
    // never gets a first frame under native Wayland, so "ready-to-show" never came.
    show: !screenshot,
    title: welcome ? "Welcome to VictoriOS" : "VictoriOS Hub",
    backgroundColor: "#04050f",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // a screenshot must show the latest frame, however long the list took to load
      backgroundThrottling: !screenshot,
      additionalArguments: [
        `--hub-welcome=${welcome ? 1 : 0}`,
        `--hub-demo=${demo ? 1 : 0}`,
        `--hub-screenshot=${screenshot ? 1 : 0}`,
        `--hub-page=${option("--page") ?? ""}`,
        `--hub-advanced=${flag("--advanced") ? 1 : 0}`,
      ],
    },
  });
  win.setMenu(null);
  // Links open in the browser, never inside the hub.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  void win.loadFile(path.join(appRoot, "dist", "renderer", "index.html"));
  if (screenshot) win.once("ready-to-show", () => win?.showInactive());
}

ipcMain.handle("hub:list", () => backend.list());
// a feature id, optionally with parts: "steam", "-wine", "steam@apt:steam-devices+flatpak:a.b.C"
const CHANGE = /^-?[a-z0-9-]+(@[\w.:+-]+)?$/;   // the backend checks the parts exist
ipcMain.handle("hub:apply", async (e, changes: unknown) => {
  if (!Array.isArray(changes) || !changes.every((c) => typeof c === "string" && CHANGE.test(c))) {
    throw new Error("bad change list");
  }
  return backend.apply(changes as string[], (p) => e.sender.send("hub:progress", p),
                       (line) => e.sender.send("hub:log", line));
});
ipcMain.handle("hub:retry-queue", (e) =>
  backend.retryQueue((p) => e.sender.send("hub:progress", p), (line) => e.sender.send("hub:log", line)));
ipcMain.handle("hub:unqueue", (_e, id: unknown) => {
  if (typeof id !== "string" || !/^[a-z0-9-]+$/.test(id)) throw new Error("bad feature id");
  return backend.unqueue(id);
});
ipcMain.handle("hub:restart", () => {
  if (demo) return;
  execFile("systemctl", ["reboot"]);
});
ipcMain.handle("hub:themes", () => (demo ? demoThemes(appRoot) : listThemes()));
ipcMain.handle("hub:apply-theme", async (_e, id: unknown) => {
  if (typeof id !== "string" || !/^[\w.-]+$/.test(id)) throw new Error("bad theme id");
  if (demo) return;
  await applyTheme(id);
});
ipcMain.handle("hub:theme-mode", () =>
  demo ? { mode: "light", theme: "Victorious Ten", canSwitch: true } : themeMode());
ipcMain.handle("hub:set-theme-mode", async (_e, mode: unknown) => {
  if (mode !== "light" && mode !== "dark") throw new Error("bad mode");
  if (demo) return { mode, theme: "Victorious Ten", canSwitch: true };
  return setThemeMode(mode);
});
// About VictoriOS: which of its packages are installed, and their versions
ipcMain.handle("hub:packages", (_e, names: unknown) => {
  if (!Array.isArray(names) || !names.every((n) => typeof n === "string" && /^[a-z0-9][a-z0-9.+-]*$/.test(n))) {
    throw new Error("bad package list");
  }
  return demo ? demoPackages(names as string[]) : installedPackages(names as string[]);
});
ipcMain.on("hub:close", () => win?.close());
ipcMain.on("hub:discover", () => {
  if (demo) return;
  spawn("plasma-discover", [], { detached: true, stdio: "ignore" }).on("error", () => undefined).unref();
});
// The screenshot test: the page says when its entrance animations are done.
ipcMain.on("hub:ready", async () => {
  if (!screenshot || !win) return;
  const image = await win.webContents.capturePage();
  fs.writeFileSync(screenshot, image.toPNG());
  app.quit();
});

app.on("second-instance", () => {
  if (win) {
    if (!win.isVisible()) win.show();
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
