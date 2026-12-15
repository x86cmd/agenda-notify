#!/usr/bin/env bash
# Troca a conta do gh para x86, cria o repositório x86/agenda-notify e envia o código.
set -euo pipefail

CONTA="${CONTA:-x86}"
REPO="${REPO:-agenda-notify}"
VISIBILIDADE="${VISIBILIDADE:-public}"   # public é necessário para GitHub Pages grátis

cd "$(dirname "$0")"

command -v gh >/dev/null || { echo "gh (GitHub CLI) não encontrado. Instale com: sudo pacman -S github-cli"; exit 1; }

# 1. Trocar a conta ativa do gh
if ! gh auth switch --hostname github.com --user "$CONTA" 2>/dev/null; then
  echo "A conta $CONTA ainda não está logada no gh. Vou abrir o login (escolha a conta $CONTA no navegador)."
  gh auth login --hostname github.com --git-protocol https --web
fi

ATIVA="$(gh api user --jq .login)"
if [[ "$ATIVA" != "$CONTA" ]]; then
  echo "A conta ativa é '$ATIVA', não '$CONTA'. Rode de novo e faça login com a conta certa."
  exit 1
fi
echo "Conta ativa no gh: $ATIVA"

# 2. Identidade dos commits deste projeto (só neste repositório)
[[ -d .git ]] || git init -q -b main
ID="$(gh api user --jq .id)"
git config user.name "$CONTA"
git config user.email "${ID}+${CONTA}@users.noreply.github.com"

# 3. Garantir que segredos não vão junto
for f in credentials.json token.json .env; do
  if git ls-files --error-unmatch "$f" >/dev/null 2>&1; then
    echo "ERRO: $f está no git. Removendo do índice (o arquivo continua no disco)."
    git rm --cached -q "$f"
  fi
done

git add .
for f in credentials.json token.json .env; do
  if git diff --cached --name-only | grep -qx "$f"; then
    echo "ERRO: $f ia ser enviado. Confira o .gitignore."; exit 1
  fi
done

if ! git diff --cached --quiet || ! git rev-parse HEAD >/dev/null 2>&1; then
  git commit -q -m "agenda-notify: notificações do Google Agenda no desktop"
fi
git branch -M main

# 4. Criar o repositório e enviar
if git remote get-url origin >/dev/null 2>&1; then
  echo "Remote origin antigo: $(git remote get-url origin) (substituindo)"
  git remote remove origin
fi

gh repo create "$CONTA/$REPO" "--$VISIBILIDADE" --source=. --remote=origin \
  --description "Notificações do Google Agenda no desktop Linux (Node.js)"

git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -u origin main

echo
echo "Pronto: https://github.com/$CONTA/$REPO"
