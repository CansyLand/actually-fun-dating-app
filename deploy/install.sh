#!/usr/bin/env bash
# One-time setup on the cansy server (privatai.com), run as root:
#   curl -fsSL https://raw.githubusercontent.com/CansyLand/actually-fun-dating-app/main/deploy/install.sh | sudo bash
#
# Same pattern as the other apps on this box:
#   - own Linux user `drawwithme`, code in /home/drawwithme/app (git clone)
#   - systemd service `drawwithme.service` on 127.0.0.1:8796, hardened like uprise-app
#   - nginx site drawwithme.parutkin.com with WebSocket upgrade, Let's Encrypt via certbot
# Safe to run again: every step checks what already exists.
set -euo pipefail

APP_USER=drawwithme
DOMAIN=drawwithme.parutkin.com
PORT=8796
REPO=https://github.com/CansyLand/actually-fun-dating-app.git
HOME_DIR=/home/$APP_USER
APP_DIR=$HOME_DIR/app

[ "$(id -u)" = 0 ] || { echo "Run me with sudo."; exit 1; }

echo "== user"
id "$APP_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$APP_USER"
chmod 750 "$HOME_DIR"
install -d -o "$APP_USER" -g "$APP_USER" "$HOME_DIR/logs" "$HOME_DIR/data"

echo "== code"
if [ -d "$APP_DIR/.git" ]; then sudo -u "$APP_USER" git -C "$APP_DIR" pull --ff-only
else sudo -u "$APP_USER" git clone "$REPO" "$APP_DIR"; fi
sudo -u "$APP_USER" bash -c "cd '$APP_DIR/app' && npm ci --omit=dev --no-audit --no-fund"
sudo -u "$APP_USER" bash "$APP_DIR/scripts/fetch-covers.sh" || echo "(covers skipped, the mockups still work)"

echo "== systemd"
cat > /etc/systemd/system/drawwithme.service <<UNIT
[Unit]
Description=drawwithme: live drawing dating prototype ($DOMAIN)
After=network-online.target
Wants=network-online.target

[Service]
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR/app
Environment=NODE_ENV=production
Environment=PORT=$PORT
Environment=HOST=127.0.0.1
Environment=DATA_DIR=$HOME_DIR/data
ExecStart=/usr/bin/node $APP_DIR/app/server.js
Restart=always
RestartSec=5
StartLimitIntervalSec=300
StartLimitBurst=10
StandardOutput=append:$HOME_DIR/logs/app.log
StandardError=append:$HOME_DIR/logs/app.log

NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectKernelTunables=true
RestrictSUIDSGID=true
LockPersonality=true
ReadWritePaths=$HOME_DIR/logs $HOME_DIR/data

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now drawwithme.service
systemctl restart drawwithme.service
sleep 1
curl -fsS "http://127.0.0.1:$PORT/health" && echo

echo "== nginx"
SITE=/etc/nginx/sites-available/$DOMAIN
if [ ! -f "$SITE" ]; then
cat > "$SITE" <<NGINX
# drawwithme: https://$DOMAIN → node on 127.0.0.1:$PORT (drawwithme.service), WebSockets on /ws.
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header X-Robots-Tag "noindex, nofollow" always;

    location /ws {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }

    access_log /var/log/nginx/drawwithme.access.log;
    error_log  /var/log/nginx/drawwithme.error.log;
}
NGINX
  ln -sf "$SITE" /etc/nginx/sites-enabled/$DOMAIN
fi
nginx -t && systemctl reload nginx

echo "== https"
if [ ! -d /etc/letsencrypt/live/$DOMAIN ]; then
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect --keep-until-expiring
fi

echo
echo "Done. Open https://$DOMAIN"
echo "Logs:    tail -f $HOME_DIR/logs/app.log"
echo "Update:  sudo $APP_DIR/deploy/update.sh"
