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

function gameDate(value) {
  return dataCurta.format(new Date(value.includes("T") ? value : `${value}T12:00:00-03:00`));
}

function gameTime(value) {
  return value.includes("T") ? horaCurta.format(new Date(value)) : "";
}

function gameId(game) {
  return game.id || [game.data, game.adversario].join("-").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function gamePage(game) {
  return `./jogo.html?id=${encodeURIComponent(gameId(game))}`;
}

function gameIsUpcoming(game) {
  return game.confirmado !== false && !game.resultado && !game.placar
    && Boolean(game.adversario?.trim() && game.local?.trim() && game.data?.includes("T"))
    && Date.parse(game.data) > Date.now();
}
