# VictoriOS Hub

The app for turning [VictoriOS](../victorios) features on or off: Steam and gaming tools, controller drivers, Wine and Windows programs, Android apps, popular apps and system tools. Its **Themes** section switches between the Victorious themes (Windows 10, 11 and 7 looks with the VictoriOS flag) and the community themes they are based on. It opens as the welcome screen the first time someone logs on, and is in the Start menu as **VictoriOS Hub**. The Control Panel's *Turn VictoriOS features on or off* link opens it too.

It's a night sky: a live starfield with twinkling stars at three depths, constellations that draw themselves in, shooting stars and drifting nebulae, under glass panels in starlight gold and nebula violet.

![VictoriOS Hub](docs/hub.png)

![Themes](docs/themes.png)

![Advanced mode](docs/advanced.png)

## How it works

- **The app:** Electron, React, TypeScript, Chakra UI, react-icons and framer-motion.
- **The backend:** the hub changes nothing itself. Everything goes through `victorios-features`, from the [`victorios`](../victorios/features) repo, which also drives the installer's Features page. The hub reads the list with `victorios-features list --json`.
- **Making changes:** *Apply changes* runs `pkexec victorios-features apply --queue-offline …` and shows its progress as it streams.
  - Features that need the internet wait in the backend's queue when it isn't reachable.
  - Drivers built for the kernel end with *Restart now / Don't restart*.
- **Security:** the page has no Node access (context isolation, sandbox, a strict content security policy). Its only channel to the system is the `window.hub` API in [`src/main/preload.ts`](src/main/preload.ts), and the main process checks every change list it receives.
- **Animations:** with the desktop's "reduce animations" setting on, the sky stands still and transitions are skipped.
- **Hardware and dependencies:** features for hardware the computer doesn't have (NVIDIA's open modules) aren't shown. Switching on a feature switches on what it needs (Google Play turns on Waydroid), and switching one off switches off what needs it, like the backend does.
- **Themes:** applying one runs `plasma-apply-lookandfeel` for the person using the hub (no administrator needed). For a Victorious theme it also sets the Kvantum style and wallpaper its package names.
- **About VictoriOS:** what VictoriOS adds to Kubuntu (the taskbar, Start menu, File Explorer, Control Panel, UAC, themes and the rest), with the installed version of each package and a link to its source, and the community projects it is built from, with their authors and licenses ([`src/renderer/about.ts`](src/renderer/about.ts)).
- **Apps:** the Apps group lists popular Flathub apps, with a *More apps in Discover* button.
- **Advanced mode** (the switch at the bottom of the sidebar, remembered):
  - Each feature card lists its parts: apt packages, release `.deb`s, Flathub apps, the repository it adds and its setup script, each with where it comes from and whether it is installed. Parts can be added or removed one by one (`victorios-features apply steam@apt:steam-devices`). A part that was installed before the feature is kept and can't be removed from here.
  - A **Queue** section shows what is waiting for the internet, with *Retry now* and *Remove from queue*.
  - While changes are made, the full output of apt, Flatpak, DKMS and the setup scripts scrolls in a log.
- **Languages:** English, Spanish, Brazilian Portuguese, German and French. The hub's own words are in [`src/renderer/i18n.ts`](src/renderer/i18n.ts), and feature names and descriptions come translated from `victorios-features`.

```text
victorios-hub              the hub
victorios-hub --welcome    the welcome screen (what victorios-welcome opens once per person)
victorios-hub --demo       sample data and simulated changes, on any OS
victorios-hub --advanced   start in advanced mode
victorios-hub --demo --page themes --screenshot shots/themes.png
                           open a section and save a screenshot (for docs and tests)
```

## Developing

```sh
npm install
npm run demo          # build and open with sample data (works on Windows and macOS too)
npm start             # build and open against the real victorios-features
npm run typecheck
```

`tests/demo-catalog.json` is the sample data. It holds every VictoriOS feature, some of them on.

## Package and test

```sh
sh build-deb.sh       # dist-deb/victorios-hub_<version>_amd64.deb (needs Node 22+ and dpkg-deb)

# from the folder holding both victorios-hub and victorios:
docker run --rm --privileged -v "$PWD:/w" -w /w/victorios-hub ubuntu:26.04 sh tests/ci-test.sh
```

`tests/ci-test.sh` builds this package and `victorios-features` in a clean Ubuntu 26.04 and installs both. It then opens the installed hub as a normal user on a virtual display, against the real backend, and saves `shots/installed.png`, `shots/installed-welcome.png` and `shots/demo.png`. It also checks that `victorios-welcome` opens the hub only once.

The package puts the app in `/usr/lib/victorios-hub` (Electron is bundled). It adds:
- the Start menu entry
- the first-logon autostart (`/etc/xdg/autostart/victorios-welcome.desktop`)
- an AppArmor profile that lets Electron's sandbox use user namespaces on Ubuntu

## Status

- It builds, installs and runs on Ubuntu 26.04 in a container, and every view renders.
- **It hasn't yet been used on a real VictoriOS desktop**, so turning a feature on from the hub, which needs a polkit prompt, is untested there. The backend underneath it is tested on its own.

## License

MIT. See [LICENSE](LICENSE). Steam and Android are trademarks of their owners. Their icons are used only to name those apps.
