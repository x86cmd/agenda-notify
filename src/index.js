import 'dotenv/config';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { carregarCliente } from './auth.js';
import { normalizarEvento, eventosParaAvisar, limparAvisados } from './avisos.js';

const CALENDARIOS = (process.env.CALENDARIOS || 'primary').split(',').map((s) => s.trim());
const ANTECEDENCIAS = (process.env.ANTECEDENCIAS || '10,1').split(',').map(Number).filter((n) => n > 0);
const INTERVALO_SEG = Number(process.env.INTERVALO_SEG || 60);
const JANELA_MIN = Math.max(...ANTECEDENCIAS) + 5; // quanto à frente buscar

const auth = await carregarCliente();
const calendar = google.calendar({ version: 'v3', auth });
const jaAvisados = new Set();

const POPUP_QML = fileURLToPath(new URL('./popup.qml', import.meta.url));
const popupsAbertos = new Set();

function notificarNativo({ titulo, corpo, urgente }) {
  const args = ['-a', 'Google Agenda', '-i', 'x-office-calendar', '-u', urgente ? 'critical' : 'normal', titulo, corpo];
  execFile('notify-send', args, (err) => {
    if (err) console.error('Falha no notify-send:', err.message);
  });
}

// Janela própria que fica até ser fechada; empilha abaixo das que já estão abertas.
function notificar(aviso) {
  let posicao = 0;
  while (popupsAbertos.has(posicao)) posicao++;
  popupsAbertos.add(posicao);

  const args = [POPUP_QML, '--', aviso.titulo, aviso.corpo, aviso.urgente ? '1' : '0', String(posicao)];
  execFile('qml6', args, { timeout: 0 }, (err) => {
    popupsAbertos.delete(posicao);
    if (err) {
      console.error('Falha no popup, usando notify-send:', err.message);
      notificarNativo(aviso);
    }
  });
}

async function buscarEventos(agora) {
  const timeMin = agora.toISOString();
  const timeMax = new Date(agora.getTime() + JANELA_MIN * 60_000).toISOString();

  const respostas = await Promise.all(
    CALENDARIOS.map((calendarId) =>
      calendar.events.list({
        calendarId,
        timeMin,
        timeMax,
        singleEvents: true, // já expande eventos recorrentes
        orderBy: 'startTime',
        maxResults: 50,
      })
    )
  );

  return respostas.flatMap((r) => r.data.items || []).map(normalizarEvento).filter(Boolean);
}

async function checar() {
  const agora = new Date();
  try {
    const eventos = await buscarEventos(agora);
    for (const aviso of eventosParaAvisar(eventos, agora, ANTECEDENCIAS, jaAvisados)) {
      console.log(`[${agora.toLocaleTimeString('pt-BR')}] Aviso: ${aviso.titulo}`);
      notificar(aviso);
    }
    limparAvisados(jaAvisados, agora);
  } catch (err) {
    // Sem internet, token expirado etc. Loga e tenta de novo no próximo ciclo.
    console.error(`[${agora.toLocaleTimeString('pt-BR')}] Erro ao checar agenda:`, err.message);
  }
}

console.log(`Monitorando ${CALENDARIOS.join(', ')} | avisos ${ANTECEDENCIAS.join(', ')} min antes | a cada ${INTERVALO_SEG}s`);
await checar();
setInterval(checar, INTERVALO_SEG * 1000);
