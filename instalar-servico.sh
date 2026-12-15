#!/usr/bin/env bash
# Instala o agenda-notify como serviço do systemd (inicia sozinho ao entrar no sistema)
set -euo pipefail

PASTA="$(cd "$(dirname "$0")" && pwd)"
NODE_BIN="$(command -v node || true)"

if [[ -z "$NODE_BIN" ]]; then
  echo "Node não encontrado no PATH. Rode este script num terminal onde 'node -v' funciona."
  exit 1
fi

if [[ ! -f "$PASTA/token.json" ]]; then
  echo "token.json não encontrado. Rode 'npm run login' antes de instalar o serviço."
  exit 1
fi

mkdir -p "$HOME/.config/systemd/user"
cat > "$HOME/.config/systemd/user/agenda-notify.service" <<EOF
[Unit]
Description=Notificações do Google Agenda
After=graphical-session.target network-online.target
PartOf=graphical-session.target

[Service]
Type=simple
WorkingDirectory=$PASTA
ExecStart=$NODE_BIN src/index.js
Restart=on-failure
RestartSec=30

[Install]
WantedBy=graphical-session.target
EOF

systemctl --user daemon-reload
systemctl --user enable --now agenda-notify
sleep 2
systemctl --user --no-pager status agenda-notify | head -n 12

echo
echo "Pronto. Para ver os logs: journalctl --user -u agenda-notify -f"
