import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CREDENTIALS_PATH = path.join(RAIZ, 'credentials.json');
export const TOKEN_PATH = path.join(RAIZ, 'token.json');
export const SCOPES = ['https://www.googleapis.com/auth/calendar.readonly'];

/** Carrega o token salvo pelo `npm run login`. */
export async function carregarCliente() {
  try {
    const conteudo = await fs.readFile(TOKEN_PATH, 'utf8');
    return google.auth.fromJSON(JSON.parse(conteudo));
  } catch {
    throw new Error(`Token não encontrado em ${TOKEN_PATH}. Rode "npm run login" primeiro.`);
  }
}

/** Salva o refresh token para não precisar logar de novo. */
export async function salvarToken(client) {
  const keys = JSON.parse(await fs.readFile(CREDENTIALS_PATH, 'utf8'));
  const key = keys.installed || keys.web;
  const payload = {
    type: 'authorized_user',
    client_id: key.client_id,
    client_secret: key.client_secret,
    refresh_token: client.credentials.refresh_token,
  };
  await fs.writeFile(TOKEN_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
}
