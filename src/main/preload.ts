// The page's only bridge to the system (sandboxed preload: just `electron` here).
import { contextBridge, ipcRenderer } from "electron";
import type { HubApi, Progress } from "../shared/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] === "1";

const api: HubApi & { screenshot: boolean; page: string; advanced: boolean; ready(): void } = {
  welcome: arg("hub-welcome"),
  demo: arg("hub-demo"),
  screenshot: arg("hub-screenshot"),
  advanced: arg("hub-advanced"),
  page: process.argv.find((a) => a.startsWith("--hub-page="))?.split("=")[1] ?? "",
  list: () => ipcRenderer.invoke("hub:list"),
  apply: (changes) => ipcRenderer.invoke("hub:apply", changes),
  retryQueue: () => ipcRenderer.invoke("hub:retry-queue"),
  unqueue: (id) => ipcRenderer.invoke("hub:unqueue", id),
  onProgress(cb) {
    const listener = (_e: unknown, p: Progress) => cb(p);
    ipcRenderer.on("hub:progress", listener);
    return () => ipcRenderer.removeListener("hub:progress", listener);
  },
  onLog(cb) {
    const listener = (_e: unknown, line: string) => cb(line);
    ipcRenderer.on("hub:log", listener);
    return () => ipcRenderer.removeListener("hub:log", listener);
  },
  restart: () => ipcRenderer.invoke("hub:restart"),
  openDiscover: () => ipcRenderer.send("hub:discover"),
  listThemes: () => ipcRenderer.invoke("hub:themes"),
  applyTheme: (id) => ipcRenderer.invoke("hub:apply-theme", id),
  themeMode: () => ipcRenderer.invoke("hub:theme-mode"),
  setThemeMode: (mode) => ipcRenderer.invoke("hub:set-theme-mode", mode),
  packages: (names) => ipcRenderer.invoke("hub:packages", names),
  close: () => ipcRenderer.send("hub:close"),
  ready: () => ipcRenderer.send("hub:ready"),
};

contextBridge.exposeInMainWorld("hub", api);
