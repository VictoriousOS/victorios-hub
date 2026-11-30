// VictoriOS Hub: the Electron main process.
//
//   victorios-hub              the hub
//   victorios-hub --welcome    the same, as the welcome screen shown at first logon
//   victorios-hub --demo       sample data and simulated changes (development, screenshots)
//   victorios-hub --demo --screenshot out.png [--welcome]
//                              render once, save a PNG, quit (the screenshot test)
//
// The page has no Node access: it talks to this process only through the preload's
// window.hub API, and this process only runs `victorios-features` (via pkexec for changes).
import { app, BrowserWindow, ipcMain, nativeTheme, shell } from "electron";
import { execFile } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { demoBackend, systemBackend, type Backend } from "./backend";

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
    show: false,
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
  win.once("ready-to-show", () => {
    if (screenshot) win?.showInactive();
    else win?.show();
  });
}

ipcMain.handle("hub:list", () => backend.list());
ipcMain.handle("hub:apply", async (e, changes: unknown) => {
  if (!Array.isArray(changes) || !changes.every((c) => typeof c === "string" && /^-?[a-z0-9-]+$/.test(c))) {
    throw new Error("bad change list");
  }
  return backend.apply(changes as string[], (p) => e.sender.send("hub:progress", p));
});
ipcMain.handle("hub:restart", () => {
  if (demo) return;
  execFile("systemctl", ["reboot"]);
});
ipcMain.on("hub:close", () => win?.close());
// The screenshot test: the page says when its entrance animations are done.
ipcMain.on("hub:ready", async () => {
  if (!screenshot || !win) return;
  const image = await win.webContents.capturePage();
  fs.writeFileSync(screenshot, image.toPNG());
  app.quit();
});

app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
