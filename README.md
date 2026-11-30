# VictoriOS Hub

The app for turning [VictoriOS](../victorios) features on or off: Steam and gaming tools, controller drivers, Wine and Windows programs, Android apps and system tools. It opens as the welcome screen the first time someone logs on, and is in the Start menu as **VictoriOS Hub**. The Control Panel's *Turn VictoriOS features on or off* link opens it too.

It's a night sky: a live starfield with twinkling stars at three depths, constellations that draw themselves in, shooting stars and drifting nebulae, under glass panels in starlight gold and nebula violet.

![VictoriOS Hub](docs/hub.png)

## How it works

- **The app:** Electron, React, TypeScript, Chakra UI, react-icons and framer-motion.
- **The backend:** the hub changes nothing itself. Everything goes through `victorios-features`, from the [`victorios`](../victorios/features) repo, which also drives the installer's Features page. The hub reads the list with `victorios-features list --json`.
- **Making changes:** *Apply changes* runs `pkexec victorios-features apply --queue-offline …` and shows its progress as it streams.
  - Features that need the internet wait in the backend's queue when it isn't reachable.
  - Drivers built for the kernel end with *Restart now / Don't restart*.
- **Security:** the page has no Node access (context isolation, sandbox, a strict content security policy). Its only channel to the system is the `window.hub` API in [`src/main/preload.ts`](src/main/preload.ts), and the main process checks every change list it receives.
- **Animations:** with the desktop's "reduce animations" setting on, the sky stands still and transitions are skipped.

```text
victorios-hub              the hub
victorios-hub --welcome    the welcome screen (what victorios-welcome opens once per person)
victorios-hub --demo       sample data and simulated changes, on any OS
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
