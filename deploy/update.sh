#!/usr/bin/env bash
# Pull the latest code from GitHub and restart. Run on the server:  sudo /home/drawwithme/app/deploy/update.sh
set -euo pipefail
APP_USER=drawwithme
APP_DIR=/home/$APP_USER/app
sudo -u "$APP_USER" git -C "$APP_DIR" pull --ff-only
sudo -u "$APP_USER" bash -c "cd '$APP_DIR/app' && npm ci --omit=dev --no-audit --no-fund"
systemctl restart drawwithme.service
sleep 1
curl -fsS http://127.0.0.1:8796/health && echo " · updated to $(sudo -u "$APP_USER" git -C "$APP_DIR" log -1 --format='%h %s')"
