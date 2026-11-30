// The page's only bridge to the system (sandboxed preload: just `electron` here).
import { contextBridge, ipcRenderer } from "electron";
import type { HubApi, Progress } from "../shared/types";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] === "1";

const api: HubApi & { screenshot: boolean; ready(): void } = {
  welcome: arg("hub-welcome"),
  demo: arg("hub-demo"),
  screenshot: arg("hub-screenshot"),
  list: () => ipcRenderer.invoke("hub:list"),
  apply: (changes) => ipcRenderer.invoke("hub:apply", changes),
  onProgress(cb) {
    const listener = (_e: unknown, p: Progress) => cb(p);
    ipcRenderer.on("hub:progress", listener);
    return () => ipcRenderer.removeListener("hub:progress", listener);
  },
  restart: () => ipcRenderer.invoke("hub:restart"),
  close: () => ipcRenderer.send("hub:close"),
  ready: () => ipcRenderer.send("hub:ready"),
};

contextBridge.exposeInMainWorld("hub", api);
