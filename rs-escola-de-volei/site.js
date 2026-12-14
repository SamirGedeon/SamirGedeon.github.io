const mobile = window.matchMedia("(max-width: 720px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const header = document.querySelector(".header");
const dock = document.querySelector(".mobile-dock");
const dockButton = dock.querySelector(".dock-menu");
const mobileMenu = document.querySelector("#menu-celular");

function useJpegFallback(image) {
  const picture = image.parentElement;
  if (picture?.localName !== "picture") return;
  for (const source of picture.querySelectorAll('source[type="image/webp"]')) source.remove();
}

document.addEventListener("error", event => {
  if (event.target instanceof HTMLImageElement) useJpegFallback(event.target);
}, true);
for (const image of document.querySelectorAll("picture img")) {
  if (image.complete && image.currentSrc && !image.naturalWidth) useJpegFallback(image);
}

if (typeof mobileMenu.showModal === "function") {
  header.classList.add("enhanced");
  dock.hidden = false;
}

dockButton.addEventListener("click", () => {
  mobileMenu.showModal();
  dockButton.setAttribute("aria-expanded", "true");
});
mobileMenu.addEventListener("close", () => dockButton.setAttribute("aria-expanded", "false"));
mobileMenu.addEventListener("keydown", event => {
  if (event.key !== "Tab") return;
  const controls = [...mobileMenu.querySelectorAll("button:not([disabled]), a[href]")]
    .filter(control => control.getClientRects().length);
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (document.activeElement !== (event.shiftKey ? first : last)) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
});
mobileMenu.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (link) {
    mobileMenu.close();
    const target = document.getElementById(link.hash.slice(1));
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  } else if (event.target === mobileMenu) {
    const { left, right, top, bottom } = mobileMenu.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) mobileMenu.close();
  }
});
mobile.addEventListener?.("change", () => {
  if (!mobile.matches && mobileMenu.open) mobileMenu.close();
});

const animated = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("in-view");
      observer.unobserve(target);
    }
  }, { threshold: .16 });
  animated.forEach(element => observer.observe(element));
}

const hero = document.querySelector(".hero");
const week = document.querySelector("#semana");
const heroPhotoUrl = safeWebUrl(clube.fotoDeAbertura?.src);
if (heroPhotoUrl) {
  const photo = clube.fotoDeAbertura;
  const replacement = new Image();
  replacement.src = heroPhotoUrl;
  replacement.decode().then(() => {
    const actionScene = hero.querySelector(".hero-scene");
    const image = actionScene.querySelector("img");
    for (const source of actionScene.querySelectorAll("picture source")) source.remove();
    image.removeAttribute("srcset");
    image.removeAttribute("sizes");
    image.src = heroPhotoUrl;
    image.alt = photo.alt;
    if (photo.foco) image.style.setProperty("--hero-foco", photo.foco);
    if (photo.focoCelular) image.style.setProperty("--hero-foco-celular", photo.focoCelular);
    const caption = actionScene.querySelector("figcaption");
    const creditUrl = safeWebUrl(photo.fonte);
    const credit = element(creditUrl ? "a" : "span", photo.credito);
    if (creditUrl) {
      credit.href = creditUrl;
      credit.target = "_blank";
      credit.rel = "noopener noreferrer";
    }
    caption.replaceChildren(element("strong", photo.titulo), credit);
  }).catch(() => { /* A foto principal continua disponível se a substituta falhar. */ });
}

let frame;
function updateOpening() {
  if (reducedMotion.matches || frame) return;
  frame = requestAnimationFrame(() => {
    const scroll = Math.max(0, window.scrollY);
    const entry = window.innerHeight - week.getBoundingClientRect().top;
    const progress = Math.min(1, Math.max(0, entry / 260));
    hero.style.setProperty("--hero-photo-shift", `${Math.min(scroll * .025, 13)}px`);
    week.style.setProperty("--court-progress", progress);
    frame = null;
  });
}
window.addEventListener("scroll", updateOpening, { passive: true });
window.addEventListener("resize", updateOpening);
reducedMotion.addEventListener?.("change", () => {
  if (reducedMotion.matches) {
    cancelAnimationFrame(frame);
    frame = null;
    hero.style.removeProperty("--hero-photo-shift");
    week.style.removeProperty("--court-progress");
  } else updateOpening();
});
updateOpening();

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function printRecords(container, entries) {
  for (const { date, name, score, description, link, game } of entries) {
    const row = element("div", "", "record");
    const detail = element("div", "", "record-detail");
    if (score) detail.append(element("strong", score, "score"));
    if (description) detail.append(element("span", description));
    row.append(element("span", date), element("strong", name), detail);
    const href = game ? gamePage(game) : safeWebUrl(link);
    if (href) {
      const source = element("a", game ? "Ver partida ↗" : "Ver registro ↗", "text-link");
      source.href = href;
      if (!game) {
        source.target = "_blank";
        source.rel = "noopener noreferrer";
      }
      source.setAttribute("aria-label", `${game ? "Ver partida" : "Ver registro"}: ${name}${description ? ` · ${description}` : ""}`);
      row.append(source);
    }
    container.append(row);
  }
}

const jogos = officialGames();
const upcoming = jogos.filter(gameIsUpcoming);
const trainingRows = [...document.querySelectorAll(".schedule tbody tr")];
const weekDate = new Intl.DateTimeFormat("pt-BR", { timeZone: fusoDoClube, day: "numeric", month: "short" });
const clubClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: fusoDoClube,
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

function updateWeekTraining() {
  const { year, month, day, hour, minute } = Object.fromEntries(
    clubClock.formatToParts(new Date()).map(({ type, value }) => [type, value])
  );
  const localTime = `${hour}:${minute}`;
  const base = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12));
  const next = trainingRows.map(row => {
    let days = (Number(row.dataset.dia) - base.getUTCDay() + 7) % 7;
    if (!days && localTime >= row.querySelector("time").dateTime) days = 7;
    return { row, days };
  }).sort((a, b) => a.days - b.days)[0];
  base.setUTCDate(base.getUTCDate() + next.days);
  const { cells } = next.row;
  document.querySelector("#semana-treino").textContent = cells[0].textContent;
  const date = document.querySelector("#semana-data");
  date.textContent = next.days === 0 ? `Hoje · ${weekDate.format(base)}` : weekDate.format(base);
  date.dateTime = base.toISOString().slice(0, 10);
  date.hidden = false;
  const hours = document.querySelector("#semana-horarios");
  const labels = trainingRows[0].closest("table").tHead.rows[0].cells;
  const rows = [1, 2].map(column => {
    const line = element("li");
    line.append(element("span", labels[column].textContent), element("strong", cells[column].textContent, "week-time"));
    return line;
  });
  hours.replaceChildren(...rows);
  hours.hidden = false;
}
updateWeekTraining();
window.addEventListener("pageshow", updateWeekTraining);

const trainingPhotos = document.querySelector("#fotos-de-treino");
const photosByDate = new Map();
for (const photo of clube.fotosDeTreino || []) {
  const src = safeWebUrl(photo?.src);
  if (!src) continue;
  const date = gameDate(photo.data) ? photo.data : "";
  if (!photosByDate.has(date)) photosByDate.set(date, []);
  photosByDate.get(date).push({ ...photo, src });
}
const photoSessions = [...photosByDate].sort(([a], [b]) => b.localeCompare(a));
const additionalSessions = document.createDocumentFragment();
for (const [date, photos] of photoSessions) {
  const section = element("section", "", "week-photo-session");
  section.append(element("h3", date ? `Treino de ${gameDate(date)}` : "Na quadra com a RS"));
  const grid = element("div", "", "session-photos");
  for (const photo of photos.slice(0, 3)) {
    const figure = element("figure");
    const image = element("img");
    image.alt = photo.alt;
    image.loading = "lazy";
    image.decoding = "async";
    image.src = photo.src;
    figure.append(image);
    if (photo.legenda) figure.append(element("figcaption", photo.legenda));
    grid.append(figure);
  }
  section.append(grid);
  additionalSessions.append(section);
}
trainingPhotos.prepend(additionalSessions);

const menuPhotoUrl = photoSessions[0]?.[1][0]?.src || heroPhotoUrl;
if (menuPhotoUrl) {
  const image = mobileMenu.querySelector(".mobile-menu-photo");
  const replacement = new Image();
  replacement.addEventListener("load", () => { image.src = menuPhotoUrl; }, { once: true });
  replacement.src = menuPhotoUrl;
}

if (clube.avisoDaSemana?.texto) {
  const { texto, link, rotulo } = clube.avisoDaSemana;
  const notice = document.querySelector("#semana-aviso");
  notice.hidden = false;
  notice.textContent = texto;
  const href = safeWebUrl(link);
  if (href && rotulo) {
    const action = element("a", rotulo);
    action.href = href;
    notice.append(" ", action);
  }
}
if (upcoming.length) {
  const next = upcoming[0];
  document.querySelector(".fixtures").hidden = false;
  document.querySelector(".fixtures .match").hidden = false;
  document.querySelector("#temporada").hidden = false;
  document.querySelector(".match-day-link").href = gamePage(next);
  const weekGame = document.querySelector("#semana-jogo-link");
  weekGame.href = gamePage(next);
  weekGame.hidden = false;
  document.querySelector("#semana-jogo").textContent = `RS × ${next.adversario}`;
  document.querySelector("#semana-jogo-horario").textContent = [weekDate.format(clubDate(next.data)), gameTime(next.data), next.local].join(" · ");
  document.querySelector("#adversario").textContent = next.adversario;
  document.querySelector("#data-jogo").textContent = gameDate(next.data);
  document.querySelector("#horario-jogo").textContent = gameTime(next.data);
  document.querySelector("#local-jogo").textContent = next.local;
  if (next.competicao) {
    document.querySelector("#competicao-jogo").textContent = next.competicao;
    document.querySelector("#competicao-item").hidden = false;
  }
  const crestUrl = safeWebUrl(next.escudoAdversario);
  if (crestUrl) {
    const crest = document.querySelector("#escudo-adversario");
    crest.addEventListener("error", () => {
      crest.hidden = true;
      document.querySelector("#escudo-reserva").hidden = false;
    }, { once: true });
    crest.src = crestUrl;
    crest.hidden = false;
    document.querySelector("#escudo-reserva").hidden = true;
  }
  const calendar = document.querySelector("#calendario");
  calendar.replaceChildren();
  printRecords(calendar, upcoming.map(game => ({
    date: [gameDate(game.data), gameTime(game.data)].filter(Boolean).join(" · "), name: game.adversario,
    description: [game.competicao, game.local].filter(Boolean).join(" · "), game
  })));
}

const results = document.querySelector("#placares");
const played = jogos.filter(jogo => jogo.resultado || jogo.placar).reverse();
const currentScore = played.find(game => game.placar);
if (currentScore) {
  document.querySelector("#ultimo-placar-fonte").textContent = "Último placar do RS";
  document.querySelector("#ultimo-placar-valor").textContent = currentScore.placar;
  document.querySelector("#ultimo-placar-times").textContent = `RS Escola de Vôlei × ${currentScore.adversario}`;
  document.querySelector("#ultimo-placar-data").textContent = [currentScore.resultado, gameDate(currentScore.data)].filter(Boolean).join(" · ");
  document.querySelector("#ultimo-placar a").href = gamePage(currentScore);
  document.querySelector("#ultimo-placar a").textContent = "Ver partida ↗";
  document.querySelector("#ultimo-placar").hidden = false;
  document.querySelector(".fixtures").hidden = false;
}
const resultsPanel = document.querySelector("#placares-painel");
resultsPanel.hidden = !played.length;
resultsPanel.open = played.length > 0;
const yearFilter = document.querySelector("#ano-placares");
const years = [...new Set(played.map(game => game.data.slice(0, 4)))].sort().reverse();
for (const year of years) yearFilter.append(new Option(year, year));
yearFilter.closest(".results-filter").hidden = years.length < 2;

function displayResults() {
  results.replaceChildren();
  const entries = played.filter(game => !yearFilter.value || game.data.startsWith(yearFilter.value));
  printRecords(results, entries.map(game => ({
    date: gameDate(game.data),
    name: game.adversario, score: game.placar, description: game.resultado, game
  })));
}
yearFilter.addEventListener("change", displayResults);
displayResults();

const competitions = document.querySelector("#campeonatos");
const competitionsPanel = document.querySelector("#campeonatos-painel");
competitionsPanel.hidden = !clube.campeonatos.length;
printRecords(competitions, clube.campeonatos.map(item => ({
  date: item.temporada, name: item.nome, description: item.detalhe, link: item.link
})));
const hasRecords = !resultsPanel.hidden || !competitionsPanel.hidden;
document.querySelector("#resultados").hidden = !hasRecords;
if (upcoming.length || hasRecords) {
  document.querySelector("#jogos").hidden = false;
  for (const id of ["menu-jogos", "menu-celular-jogos"]) {
    const link = document.getElementById(id);
    link.hidden = false;
    if (!upcoming.length) link.textContent = "Resultados";
  }
  if (!upcoming.length) document.querySelector("#jogos-tipo").textContent = "RESULTADOS";
}

const emailContact = document.querySelector("#email-clube");
if (typeof clube.email === "string" && /^[^\s@?#&]+@[^\s@?#&]+\.[^\s@?#&]+$/.test(clube.email)) {
  const emailLink = emailContact.querySelector("a");
  emailLink.href = `mailto:${clube.email}`;
  emailLink.textContent = clube.email;
  emailContact.hidden = false;
}

const registration = document.querySelector("#inscricao");
const whatsappMessage = registration.elements.namedItem("text");
for (const hours of registration.querySelectorAll("[data-training-hours]")) {
  const column = Number(hours.dataset.trainingHours);
  hours.replaceChildren(...trainingRows.map(row => {
    const slot = element("span");
    slot.append(element("span", row.cells[0].textContent), element("strong", row.cells[column].textContent));
    return slot;
  }));
}
registration.hidden = false;

function updateGroup() {
  const selected = registration.querySelector('[name="turma"]:checked');
  const name = selected?.labels[0].querySelector(".training-option-title").textContent;
  whatsappMessage.value = name ? `Oi! Quero combinar uma aula experimental na RS Escola de Vôlei.\nMinha turma: ${name}.` : "";
}
registration.addEventListener("change", updateGroup);
registration.addEventListener("submit", updateGroup);
registration.addEventListener("formdata", event => event.formData.delete("turma"));
window.addEventListener("pageshow", updateGroup);
updateGroup();
