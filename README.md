# agenda-notify

Mostra notificações do desktop (Manjaro/Linux) antes dos eventos do Google Agenda, usando a Google Calendar API.

## 1. Criar as credenciais no Google Cloud (uma vez)

1. Acesse https://console.cloud.google.com e crie um projeto (ex.: `agenda-notify`).
2. **APIs e serviços > Biblioteca**: procure **Google Calendar API** e clique em **Ativar**.
3. **APIs e serviços > Tela de permissão OAuth** (ou "Google Auth Platform"):
   - Tipo de usuário: **Externo**
   - Preencha nome do app e seu e-mail
   - Em **Público-alvo / Usuários de teste**, adicione o seu próprio e-mail do Google
4. **Credenciais > Criar credenciais > ID do cliente OAuth**:
   - Tipo de aplicativo: **App para computador (Desktop)**
   - Baixe o JSON e salve na raiz do projeto como `credentials.json`

> **Atenção (token que expira em 7 dias):** enquanto o app estiver no status **"Em teste"**,
> o Google invalida o login a cada 7 dias. Para não precisar refazer o login toda semana,
> na tela de permissão OAuth clique em **Publicar app** (status "Em produção").
> Para uso pessoal não precisa passar pela verificação do Google: no login vai aparecer
> o aviso "O Google não verificou este app". Clique em **Avançado > Acessar agenda-notify**.

## 2. Instalar e fazer login

```bash
npm install
cp .env.example .env
npm run login   # abre o navegador; autorize o acesso de leitura à agenda
npm test        # testes da lógica de avisos
npm start       # deixa rodando e mostra as notificações
```

Para testar se o `notify-send` funciona no seu desktop:

```bash
notify-send "Teste" "Funcionou"
```

(Se não existir: `sudo pacman -S libnotify`.)

## 3. Rodar automaticamente ao fazer login (systemd)

```bash
mkdir -p ~/.config/systemd/user
cp agenda-notify.service ~/.config/systemd/user/
# confira o WorkingDirectory dentro do arquivo
systemctl --user daemon-reload
systemctl --user enable --now agenda-notify
```

Ver os logs:

```bash
journalctl --user -u agenda-notify -f
```

Depois de mudar o `.env` ou o código:

```bash
systemctl --user restart agenda-notify
```

## Configuração (`.env`)

| Variável        | Padrão    | O que faz                                      |
|-----------------|-----------|------------------------------------------------|
| `CALENDARIOS`   | `primary` | IDs das agendas, separados por vírgula         |
| `ANTECEDENCIAS` | `10,1`    | Minutos antes do evento para avisar            |
| `INTERVALO_SEG` | `60`      | Intervalo entre consultas à API                |

## Como funciona

- `src/login.js`: faz o login OAuth uma vez e salva o `token.json` (com refresh token).
- `src/index.js`: a cada `INTERVALO_SEG` busca os eventos dos próximos minutos
  (`singleEvents: true` já expande eventos recorrentes) e chama o `notify-send`.
- `src/avisos.js`: lógica pura que decide o que notificar (testada em `test/`).
  Ignora eventos de dia inteiro, cancelados e os que você recusou.
  Se várias antecedências disparam juntas (ex.: você ligou o PC 30s antes da reunião), manda só uma notificação.

## Segurança

`credentials.json`, `token.json` e `.env` estão no `.gitignore`. Não suba esses arquivos para o GitHub.
O `token.json` dá acesso de leitura à sua agenda. Se vazar, revogue em
https://myaccount.google.com/permissions.
