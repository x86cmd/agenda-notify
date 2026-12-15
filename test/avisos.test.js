import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarEvento, eventosParaAvisar, limparAvisados } from '../src/avisos.js';

const agora = new Date('2026-12-14T15:00:00-03:00');
const emMin = (m) => new Date(agora.getTime() + m * 60_000);
const ev = (id, min) => ({ id, titulo: `Evento ${id}`, inicio: emMin(min), local: null, link: null });

test('ignora evento de dia inteiro, cancelado ou recusado', () => {
  assert.equal(normalizarEvento({ id: 'a', start: { date: '2026-12-14' } }), null);
  assert.equal(normalizarEvento({ id: 'b', status: 'cancelled', start: { dateTime: emMin(5).toISOString() } }), null);
  assert.equal(
    normalizarEvento({
      id: 'c',
      start: { dateTime: emMin(5).toISOString() },
      attendees: [{ self: true, responseStatus: 'declined' }],
    }),
    null
  );
});

test('normaliza evento com horário', () => {
  const n = normalizarEvento({ id: 'x', summary: 'Daily', start: { dateTime: emMin(5).toISOString() }, hangoutLink: 'https://meet' });
  assert.equal(n.titulo, 'Daily');
  assert.equal(n.link, 'https://meet');
});

test('avisa quando entra na antecedência e não repete', () => {
  const avisados = new Set();
  assert.equal(eventosParaAvisar([ev('1', 15)], agora, [10, 1], avisados).length, 0);
  assert.equal(eventosParaAvisar([ev('1', 8)], agora, [10, 1], avisados).length, 1);
  assert.equal(eventosParaAvisar([ev('1', 8)], agora, [10, 1], avisados).length, 0);
});

test('avisa de novo na antecedência menor, como urgente', () => {
  const avisados = new Set();
  const inicio = emMin(8);
  eventosParaAvisar([{ ...ev('1', 0), inicio }], agora, [10, 1], avisados);
  const depois = new Date(inicio.getTime() - 30_000);
  const avisos = eventosParaAvisar([{ ...ev('1', 0), inicio }], depois, [10, 1], avisados);
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].urgente, true);
});

test('se várias antecedências disparam juntas, manda só uma notificação', () => {
  const avisados = new Set();
  assert.equal(eventosParaAvisar([ev('1', 0.5)], agora, [10, 1], avisados).length, 1);
  assert.equal(eventosParaAvisar([ev('1', 0.5)], agora, [10, 1], avisados).length, 0);
});

test('não avisa evento que já começou', () => {
  assert.equal(eventosParaAvisar([ev('1', -2)], agora, [10, 1], new Set()).length, 0);
});

test('limpa chaves de eventos antigos', () => {
  const avisados = new Set();
  eventosParaAvisar([ev('1', 5)], agora, [10], avisados);
  limparAvisados(avisados, new Date(agora.getTime() + 3 * 3_600_000));
  assert.equal(avisados.size, 0);
});
