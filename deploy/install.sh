#!/bin/sh
# Install the game server as a systemd user service that starts at boot (no sudo needed, usually).
set -e
here=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p ~/.config/systemd/user
sed "s#@HERE@#$here#" "$here/deploy/i-am-spider.service" > ~/.config/systemd/user/i-am-spider.service
systemctl --user daemon-reload
systemctl --user enable --now i-am-spider.service
# keep user services running when nobody is logged in, so it's up right after a reboot
loginctl enable-linger "$USER" || echo "Couldn't turn on lingering: run  sudo loginctl enable-linger $USER  so it starts before you log in."
systemctl --user --no-pager status i-am-spider.service | head -5
