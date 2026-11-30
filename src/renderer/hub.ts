import type { HubApi } from "../shared/types";

declare global {
  interface Window {
    hub: HubApi & { screenshot: boolean; page: string; advanced: boolean; ready(): void };
  }
}

export const hub = window.hub;
