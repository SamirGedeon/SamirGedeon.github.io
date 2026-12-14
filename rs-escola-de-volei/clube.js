const clube = {
  email: "",
  // Foto do RS: { src, alt, titulo, credito, fonte?, foco?, focoCelular? }
  fotoDeAbertura: null,
  // Sessões adicionais à galeria do index.html: [{ src, alt, data?, legenda? }].
  // Use data no formato AAAA-MM-DD.
  fotosDeTreino: [],
  // Destaque da semana: { texto, link?, rotulo? }
  avisoDaSemana: null,
  // Jogo: { id, data, fim?, adversario, escudoAdversario?, local, mapa?, competicao, confirmado?, resultado?, placar?, sets?, fotos?, link? }
  // A agenda usa jogos futuros com adversário, local e data ISO com horário e fuso (-03:00).
  // Use confirmado: false para manter uma partida provisória fora da agenda.
  // Mantenha o id ao atualizar a partida. Sets no formato [[RS, adversário], ...].
  // Fotos no formato [{ src, alt, legenda? }].
  jogos: [],
  // Campeonato do RS: { temporada, nome, detalhe, link? }
  campeonatos: []
};

const fusoDoClube = "America/Sao_Paulo";
const dataCurta = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: fusoDoClube });
const horaCurta = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short", timeZone: fusoDoClube });

function safeWebUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, location.href);
    const web = url.protocol === "https:" || (url.protocol === "http:" && url.origin === location.origin);
    return web && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function clubDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) return NaN;
  const day = value.slice(0, 10);
  const normalized = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(normalized.getTime()) || normalized.toISOString().slice(0, 10) !== day) return NaN;
  if (!value.includes("T")) return Date.parse(`${day}T12:00:00-03:00`);
  return Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}-03:00`);
}

function gameDate(value) {
  const date = clubDate(value);
  return Number.isFinite(date) ? dataCurta.format(date) : "";
}

function gameTime(value) {
  const date = clubDate(value);
  return Number.isFinite(date) && value.includes("T") ? horaCurta.format(date) : "";
}

function officialGames() {
  return clube.jogos
    .filter(game => typeof game?.adversario === "string" && game.adversario.trim() && Number.isFinite(clubDate(game.data)))
    .sort((a, b) => clubDate(a.data) - clubDate(b.data));
}

function gameId(game) {
  return game.id ? String(game.id) : [game.data, game.adversario].join("-").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function gamePage(game) {
  return `./jogo.html?id=${encodeURIComponent(gameId(game))}`;
}

function gameIsUpcoming(game) {
  return game.confirmado !== false && !game.resultado && !game.placar
    && typeof game.local === "string" && Boolean(game.local.trim())
    && Boolean(gameTime(game.data)) && clubDate(game.data) > Date.now();
}
