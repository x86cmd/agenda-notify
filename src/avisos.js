// Lógica pura: decide quais eventos devem gerar notificação agora.
// Não fala com o Google nem com o sistema, por isso é fácil de testar.

const MINUTO = 60_000;

/**
 * Converte um evento da Calendar API num objeto simples.
 * Retorna null para eventos de dia inteiro ou cancelados.
 */
export function normalizarEvento(ev) {
  if (ev.status === 'cancelled') return null;
  if (!ev.start?.dateTime) return null; // dia inteiro (só tem start.date)

  const meuStatus = ev.attendees?.find((a) => a.self)?.responseStatus;
  if (meuStatus === 'declined') return null;

  return {
    id: ev.id,
    titulo: ev.summary || '(sem título)',
    inicio: new Date(ev.start.dateTime),
    local: ev.location || null,
    link: ev.hangoutLink || null,
  };
}

/**
 * @param {Array} eventos      eventos já normalizados
 * @param {Date}  agora
 * @param {number[]} antecedencias  minutos antes do início, ex.: [10, 1]
 * @param {Set<string>} jaAvisados  chaves já notificadas (é atualizado aqui)
 * @returns {Array<{titulo: string, corpo: string, urgente: boolean}>}
 */
export function eventosParaAvisar(eventos, agora, antecedencias, jaAvisados) {
  const avisos = [];

  for (const ev of eventos) {
    const faltaMs = ev.inicio - agora;
    if (faltaMs <= 0) continue; // já começou

    // Antecedências cujo momento de aviso já chegou
    const disparadas = antecedencias.filter((min) => faltaMs <= min * MINUTO);
    const chaves = disparadas.map((min) => `${ev.id}|${ev.inicio.toISOString()}|${min}`);
    const novas = chaves.filter((c) => !jaAvisados.has(c));
    if (novas.length === 0) continue;

    // Marca todas as disparadas para não mandar duas notificações de uma vez
    chaves.forEach((c) => jaAvisados.add(c));

    const faltaMin = Math.max(1, Math.round(faltaMs / MINUTO));
    const hora = ev.inicio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const linhas = [`Começa às ${hora} (em ${faltaMin} min)`];
    if (ev.local) linhas.push(`📍 ${ev.local}`);
    if (ev.link) linhas.push(ev.link);

    avisos.push({
      titulo: ev.titulo,
      corpo: linhas.join('\n'),
      urgente: faltaMin <= Math.min(...antecedencias),
    });
  }

  return avisos;
}

/** Remove chaves de eventos que já passaram, para o Set não crescer pra sempre. */
export function limparAvisados(jaAvisados, agora) {
  for (const chave of jaAvisados) {
    const inicio = new Date(chave.split('|')[1]);
    if (inicio < agora - 60 * MINUTO) jaAvisados.delete(chave);
  }
}
