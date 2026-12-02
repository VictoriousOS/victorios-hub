#!/bin/sh
# Build the victorios-hub .deb (Linux, x86-64): sh build-deb.sh [outdir]
# Needs Node.js 22+ with npm, and dpkg-deb. Electron is bundled in the package.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${1:-$HERE/dist-deb}
cd "$HERE"
VERSION=$(node -p 'require("./package.json").version')

npm ci --no-audit --no-fund
npm run typecheck
npm run package                      # -> release/linux-unpacked

PKG=$(mktemp -d)
trap 'rm -rf "$PKG"' EXIT
mkdir -p "$PKG/usr/lib" "$PKG/usr/bin"
cp -a release/linux-unpacked "$PKG/usr/lib/victorios-hub"
install -m 755 packaging/victorios-hub "$PKG/usr/bin/victorios-hub"
install -m 755 packaging/victorios-welcome "$PKG/usr/bin/victorios-welcome"
install -D -m 644 packaging/victorios-hub.desktop "$PKG/usr/share/applications/victorios-hub.desktop"
install -D -m 644 packaging/victorios-welcome.desktop "$PKG/etc/xdg/autostart/victorios-welcome.desktop"
install -D -m 644 packaging/victorios-hub.svg "$PKG/usr/share/icons/hicolor/scalable/apps/victorios-hub.svg"
install -D -m 644 packaging/victorios-hub.apparmor "$PKG/etc/apparmor.d/victorios-hub"
install -D -m 644 LICENSE "$PKG/usr/share/doc/victorios-hub/copyright"
# Electron's setuid sandbox helper, for systems where user namespaces are unavailable
chmod 4755 "$PKG/usr/lib/victorios-hub/chrome-sandbox"

mkdir -p "$PKG/DEBIAN"
printf '/etc/xdg/autostart/victorios-welcome.desktop\n/etc/apparmor.d/victorios-hub\n' > "$PKG/DEBIAN/conffiles"
size=$(du -sk "$PKG/usr" | cut -f1)
cat > "$PKG/DEBIAN/control" <<EOF
Package: victorios-hub
Version: $VERSION
Architecture: amd64
Maintainer: VictoriOS contributors <noreply@victorios.invalid>
Section: admin
Priority: optional
Installed-Size: $size
Depends: victorios-features, victorios-themes, pkexec | policykit-1, libgtk-3-0t64 | libgtk-3-0, libnss3, libasound2t64 | libasound2, libgbm1, libxshmfence1, libsecret-1-0, libxss1, libnotify4, xdg-utils
Description: VictoriOS Hub
 Turn VictoriOS features on or off: Steam and gaming tools, controller drivers,
 Wine and Windows apps, Android apps and system tools. Shown as the welcome
 screen at first logon, and in the Start menu as "VictoriOS Hub".
EOF
cat > "$PKG/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
if [ "$1" = configure ] && command -v apparmor_parser >/dev/null && [ -d /sys/kernel/security/apparmor ]; then
    apparmor_parser -r -T -W /etc/apparmor.d/victorios-hub || true
fi
exit 0
EOF
chmod 755 "$PKG/DEBIAN/postinst"

mkdir -p "$OUT"
dpkg-deb --root-owner-group --build "$PKG" "$OUT/victorios-hub_${VERSION}_amd64.deb" >/dev/null
echo "built $OUT/victorios-hub_${VERSION}_amd64.deb"
