#!/bin/sh
# Build victorios-hub, victorios-features and victorios-themes, install them in a clean Ubuntu 26.04, and open
# the installed hub as a normal user on a virtual display, against the real backend.
# Screenshots go to shots/. Run from the folder holding both repos:
#   docker run --rm --privileged -v "$PWD:/w" -w /w/victorios-hub ubuntu:26.04 sh tests/ci-test.sh
set -eu
export DEBIAN_FRONTEND=noninteractive
HUB=$(pwd)
VICTORIOS=${VICTORIOS:-$HUB/../victorios}
step() { printf '\n== %s\n' "$*"; }
fail() { echo "FAIL: $*" >&2; exit 1; }

step "tools"
apt-get update -qq >/dev/null
apt-get install -y -qq nodejs npm dpkg-dev python3 python3-pil gtk-update-icon-cache curl xvfb xauth desktop-file-utils fonts-noto-core \
    ca-certificates >/tmp/apt.log 2>&1 || { tail -30 /tmp/apt.log; fail "apt"; }
node --version

step "build (in a copy: the checkout's node_modules may be another OS's)"
src=$(mktemp -d)
tar -C "$HUB" --exclude=node_modules --exclude=dist --exclude=release --exclude=shots --exclude=dist-deb -cf - . | tar -C "$src" -xf -
sh "$src/build-deb.sh" /tmp/out >/tmp/build.log 2>&1 || { tail -40 /tmp/build.log; fail "build-deb.sh"; }
sh "$VICTORIOS/features/build-deb.sh" /tmp/out >/dev/null
sh "$VICTORIOS/themes/build-deb.sh" /tmp/out >/tmp/themes.log 2>&1 || { tail -30 /tmp/themes.log; fail "victorios-themes"; }
ls -l /tmp/out

step "install"
apt-get install -y -qq /tmp/out/victorios-features_*_all.deb /tmp/out/victorios-themes_*_all.deb /tmp/out/victorios-hub_*_amd64.deb \
    >/tmp/apt.log 2>&1 || { tail -30 /tmp/apt.log; fail "install"; }
[ -x /usr/bin/victorios-hub ] || fail "launcher"
grep -q -- "--ozone-platform=x11" /usr/bin/victorios-hub || fail "launcher: not through X11"
[ "$(stat -c %a /usr/lib/victorios-hub/chrome-sandbox)" = 4755 ] || fail "chrome-sandbox mode"
desktop-file-validate /usr/share/applications/victorios-hub.desktop || fail "desktop file"
desktop-file-validate /etc/xdg/autostart/victorios-welcome.desktop || fail "autostart file"

step "run the installed hub as a normal user (real victorios-features)"
useradd -m tester
mkdir -p "$HUB/shots"
shoot() {   # shoot NAME ARGS...
    name=$1; shift
    runuser -u tester -- env HOME=/home/tester xvfb-run -a -s "-screen 0 1280x800x24" \
        timeout 90 victorios-hub "$@" --screenshot "/tmp/$name.png" >"/tmp/$name.log" 2>&1 \
        || { cat "/tmp/$name.log"; fail "victorios-hub $*"; }
    [ -s "/tmp/$name.png" ] || { cat "/tmp/$name.log"; fail "no screenshot for $name"; }
    cp "/tmp/$name.png" "$HUB/shots/$name.png"
    echo "shots/$name.png"
}
shoot installed
shoot installed-welcome --welcome
shoot demo --demo

step "first logon: victorios-welcome opens the hub once"
cat > /usr/local/bin/victorios-hub <<'EOF'
#!/bin/sh
echo "hub $*" >> /tmp/welcome-calls
EOF
chmod +x /usr/local/bin/victorios-hub
runuser -u tester -- env HOME=/home/tester PATH="/usr/local/bin:$PATH" victorios-welcome
runuser -u tester -- env HOME=/home/tester PATH="/usr/local/bin:$PATH" victorios-welcome
[ "$(cat /tmp/welcome-calls)" = "hub --welcome" ] || fail "welcome calls: $(cat /tmp/welcome-calls)"
rm /usr/local/bin/victorios-hub

step "remove"
apt-get remove -y -qq victorios-hub >/dev/null
[ ! -e /usr/bin/victorios-hub ] || fail "launcher left behind"
printf '\nALL OK\n'
