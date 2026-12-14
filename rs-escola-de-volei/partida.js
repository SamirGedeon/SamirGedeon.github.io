const games = officialGames();
const query = new URLSearchParams(location.search);
const requestedId = query.get("id");
const nextGame = games.find(gameIsUpcoming);
const game = requestedId ? games.find(game => gameId(game) === requestedId) : nextGame;
document.querySelector("#jogo-agenda").hidden = !nextGame;

function create(tag, content) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  return node;
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 3).map(word => word.charAt(0)).join("").toUpperCase();
}

function download(blob, filename) {
  const link = create("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function icalText(value) {
  return value.replaceAll("\\", "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/[;,]/g, "\\$&");
}

function icalDate(value) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  const parts = [];
  let part = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      parts.push(part);
      part = " ";
      bytes = 1;
    }
    part += char;
    bytes += size;
  }
  return [...parts, part].join("\r\n");
}

function exportCalendar(game, title) {
  const start = clubDate(game.data);
  const end = clubDate(game.fim);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RS Escola de Vôlei//Calendario//PT",
    "BEGIN:VEVENT", `UID:${icalText(gameId(game))}@rsvoleyboll`,
    `DTSTAMP:${icalDate(Date.now())}`, `DTSTART:${icalDate(start)}`,
    `SUMMARY:${icalText(title)}`,
  ];
  if (end > start) lines.push(`DTEND:${icalDate(end)}`);
  if (game.local) lines.push(`LOCATION:${icalText(game.local)}`);
  if (game.competicao) lines.push(`DESCRIPTION:${icalText(game.competicao)}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  download(new Blob([lines.map(foldCalendarLine).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }), `${gameId(game)}.ics`);
}

async function crestImage(url) {
  url = safeWebUrl(url);
  if (!url) return null;
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function drawCrest(ctx, image, label, x, y) {
  if (image) {
    const scale = Math.min(222 / image.width, 222 / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
    return;
  }
  ctx.strokeStyle = "#ecc776";
  ctx.strokeRect(x - 77, y - 77, 154, 154);
  ctx.fillStyle = "#ecc776";
  ctx.font = '900 55px "Barlow Condensed", sans-serif';
  ctx.fillText(initials(label), x, y + 18, 126);
}

async function createPoster(game) {
  const display = '"Barlow Condensed", Impact, sans-serif';
  const body = '"Manrope", Arial, sans-serif';
  const [homeCrest, awayCrest] = await Promise.all([
    crestImage("./assets/brasao.png"), crestImage(game.escudoAdversario),
    document.fonts.load('900 155px "Barlow Condensed"'), document.fonts.load('800 34px "Manrope"')
  ]);
  const canvas = create("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#131210";
  ctx.fillRect(0, 0, 1080, 1350);
  const light = ctx.createRadialGradient(970, 650, 10, 970, 650, 880);
  light.addColorStop(0, "#574323");
  light.addColorStop(1, "#131210");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#ecc776";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 984, 1254);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ecc776";
  ctx.font = `800 32px ${body}`;
  ctx.fillText("RS ESCOLA DE VÔLEI · MIGUEL PEREIRA, RJ", 540, 122, 930);
  ctx.fillStyle = "#f7f4eb";
  ctx.font = `900 152px ${display}`;
  ctx.fillText("DIA DE JOGO", 540, 335, 940);
  drawCrest(ctx, homeCrest, "RS Escola de Vôlei", 285, 600);
  drawCrest(ctx, awayCrest, game.adversario, 795, 600);
  ctx.fillStyle = "#ecc776";
  ctx.font = `900 120px ${display}`;
  ctx.fillText("×", 540, 634);
  ctx.fillStyle = "#f7f4eb";
  ctx.font = `900 66px ${display}`;
  ctx.fillText("RS ESCOLA DE VÔLEI", 285, 800, 450);
  ctx.fillText(game.adversario.toUpperCase(), 795, 800, 450);
  ctx.fillStyle = "#ecc776";
  ctx.fillRect(85, 886, 910, 2);
  ctx.font = `900 76px ${display}`;
  ctx.fillText(`${gameDate(game.data)} · ${gameTime(game.data)}`, 540, 1002, 880);
  ctx.fillStyle = "#f7f4eb";
  ctx.font = `800 37px ${body}`;
  ctx.fillText(game.local, 540, 1084, 880);
  ctx.font = `700 28px ${body}`;
  ctx.fillText(game.competicao || "Voleibol", 540, 1166, 880);
  ctx.fillStyle = "#ecc776";
  ctx.fillText("@RSESCOLADEVOLEI", 540, 1246, 880);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Cartaz indisponível")), "image/png");
  });
}

function showSets(game, home) {
  if (!game.sets?.length) return;
  const panel = document.querySelector("#jogo-sets");
  const header = create("tr");
  for (const label of ["Set", home, game.adversario]) {
    const th = create("th", label);
    th.scope = "col";
    header.append(th);
  }
  panel.querySelector("thead").append(header);
  game.sets.forEach(([us, them], index) => {
    const row = create("tr");
    const name = create("th", `${index + 1}º`);
    name.scope = "row";
    row.append(name, create("td", String(us)), create("td", String(them)));
    panel.querySelector("tbody").append(row);
  });
  panel.hidden = false;
}

function showPhotos(photos) {
  if (!photos?.length) return;
  const panel = document.querySelector("#jogo-fotos");
  const grid = panel.querySelector(".game-photos");
  for (const photo of photos) {
    const src = safeWebUrl(photo?.src);
    if (!src) continue;
    const figure = create("figure");
    const image = create("img");
    image.src = src;
    image.alt = photo.alt;
    image.loading = "lazy";
    figure.append(image);
    if (photo.legenda) figure.append(create("figcaption", photo.legenda));
    grid.append(figure);
  }
  panel.hidden = !grid.childElementCount;
}

function startCountdown(date) {
  if (!gameTime(date)) return;
  const panel = document.querySelector("#jogo-contagem");
  const values = ["dias", "horas", "minutos"].map(id => document.querySelector(`#jogo-${id}`));
  const start = clubDate(date);
  let timer;
  function update() {
    const remaining = start - Date.now();
    panel.hidden = remaining <= 0;
    if (panel.hidden) {
      clearInterval(timer);
      return;
    }
    const mins = Math.ceil(remaining / 60000);
    [Math.floor(mins / 1440), Math.floor(mins % 1440 / 60), mins % 60].forEach((value, index) => {
      values[index].textContent = String(value).padStart(2, "0");
    });
  }
  update();
  if (!panel.hidden) timer = setInterval(update, 15000);
}

function enableActions(game, title) {
  const actions = document.querySelector(".game-actions");
  const directions = actions.querySelector("#jogo-mapa");
  const calendar = actions.querySelector("#jogo-calendario");
  const poster = actions.querySelector("#jogo-cartaz");
  const share = actions.querySelector("#jogo-compartilhar");
  const source = actions.querySelector("#jogo-fonte");
  const status = document.querySelector("#jogo-status");
  const sourceUrl = safeWebUrl(game.link);
  if (sourceUrl) {
    source.href = sourceUrl;
    source.hidden = false;
  }
  if (gameIsUpcoming(game) && (game.mapa || game.local)) {
    directions.href = safeWebUrl(game.mapa) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(game.local)}`;
    directions.hidden = false;
  }
  if (gameIsUpcoming(game) && gameTime(game.data)) {
    calendar.hidden = false;
    calendar.addEventListener("click", () => exportCalendar(game, title));
    if (game.local) {
      const filename = `cartaz-${gameId(game)}.png`;
      let posterFile;
      const getPoster = async () => {
        posterFile ||= createPoster(game).then(blob => new File([blob], filename, { type: "image/png" }));
        return posterFile;
      };
      // Prepare the image before a share tap so the browser keeps its user activation.
      if (navigator.canShare?.({ files: [new File([], filename, { type: "image/png" })] })) {
        getPoster().then(file => {
          if (!navigator.canShare({ files: [file] })) return;
          share.hidden = false;
          share.addEventListener("click", () => {
            navigator.share({ files: [file], title }).catch(error => {
              if (error.name !== "AbortError") status.textContent = "Use Baixar cartaz para salvar a imagem.";
            });
          });
        }).catch(() => { posterFile = undefined; });
      }
      poster.hidden = false;
      poster.addEventListener("click", async () => {
        poster.disabled = true;
        status.textContent = "";
        try {
          download(await getPoster(), filename);
          status.textContent = "Cartaz pronto para compartilhar.";
        } catch {
          posterFile = undefined;
          status.textContent = "O cartaz não carregou. Tente baixar novamente.";
        } finally {
          poster.disabled = false;
        }
      });
    }
  }
  actions.hidden = [...actions.children].every(action => action.hidden);
}

if (game) {
  const home = "RS Escola de Vôlei";
  const title = `${home} × ${game.adversario}`;
  const result = game.placar || game.resultado;
  document.title = `${title} — RS Escola de Vôlei`;
  if (result) document.querySelector("#jogo-titulo").replaceChildren("REGISTRO DE ", create("em", "JOGO."));
  document.querySelector("#jogo-pendente").hidden = true;
  document.querySelector("#jogo-cartao").hidden = false;
  document.querySelector("#jogo-casa").textContent = home;
  document.querySelector("#jogo-fora").textContent = game.adversario;
  const away = document.querySelector("#jogo-escudo-fora");
  const fallback = document.querySelector("#jogo-sigla");
  fallback.textContent = initials(game.adversario);
  const crestUrl = safeWebUrl(game.escudoAdversario);
  if (crestUrl) {
    away.addEventListener("error", () => {
      away.hidden = true;
      fallback.hidden = false;
    });
    away.src = crestUrl;
    away.hidden = false;
    fallback.hidden = true;
  }
  if (game.placar) {
    const score = document.querySelector("#jogo-placar");
    score.textContent = game.placar;
    score.setAttribute("aria-label", `Placar: ${game.placar}`);
  }
  const meta = document.querySelector(".game-meta");
  for (const [label, value] of [
    [game.registro ? "Registro publicado em" : "Data", gameDate(game.data)],
    ["Horário", gameTime(game.data) || (result ? "" : "A confirmar")],
    ["Local", game.local || (result ? "" : "A confirmar")],
    ["Competição", game.competicao || game.resultado]
  ]) {
    if (!value) continue;
    const pair = create("div");
    pair.append(create("dt", label), create("dd", value));
    meta.append(pair);
  }
  enableActions(game, title);
  if (gameIsUpcoming(game)) startCountdown(game.data);
  showSets(game, home);
  showPhotos(game.fotos);
} else if (requestedId) {
  document.querySelector("#jogo-pendente p").textContent = "Esse registro não está disponível.";
}
