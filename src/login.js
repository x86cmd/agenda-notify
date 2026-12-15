// Rode uma vez: mostra um link, você autoriza no navegador e o token fica salvo em token.json
import http from 'node:http';
import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { google } from 'googleapis';
import { CREDENTIALS_PATH, SCOPES, TOKEN_PATH, salvarToken } from './auth.js';

const keys = JSON.parse(await fs.readFile(CREDENTIALS_PATH, 'utf8'));
const key = keys.installed || keys.web;

// Servidor local temporário que recebe a resposta do Google
const server = http.createServer();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const redirectUri = `http://127.0.0.1:${server.address().port}`;

const client = new google.auth.OAuth2(key.client_id, key.client_secret, redirectUri);
const url = client.generateAuthUrl({
  access_type: 'offline', // necessário para receber o refresh_token
  prompt: 'consent',
  scope: SCOPES,
});

console.log('\nAbra este link no navegador para autorizar (se não abrir sozinho):\n');
console.log(url + '\n');
execFile('xdg-open', [url], () => {});

const code = await new Promise((resolve, reject) => {
  server.on('request', (req, res) => {
    const params = new URL(req.url, redirectUri).searchParams;
    const code = params.get('code');
    const erro = params.get('error');
    if (!code && !erro) return res.end(); // ex.: /favicon.ico

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(code ? '<h2>Login feito! Pode fechar esta aba.</h2>' : '<h2>Login cancelado.</h2>');
    code ? resolve(code) : reject(new Error(`Login cancelado: ${erro}`));
  });
});
server.close();

const { tokens } = await client.getToken(code);
client.setCredentials(tokens);

if (!tokens.refresh_token) {
  console.error('O Google não devolveu refresh_token. Rode "npm run login" de novo.');
  process.exit(1);
}

await salvarToken(client);
console.log(`Login feito. Token salvo em ${TOKEN_PATH}`);
