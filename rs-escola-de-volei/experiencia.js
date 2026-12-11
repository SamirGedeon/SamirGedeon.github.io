const roles = {
  levantador: ["Levantador", "Organiza o ataque. Recebe a segunda bola e escolhe quem vai atacar, variando a altura e a velocidade do passe."],
  ponteiro: ["Ponteiro", "Ataca pelas pontas e ajuda na recepção do saque e na defesa. Precisa se adaptar tanto perto quanto longe da rede."],
  central: ["Central", "Fecha o bloqueio no meio e se desloca para ajudar nas pontas. No ataque, costuma receber bolas rápidas."],
  oposto: ["Oposto", "Joga no rodízio oposto ao levantador. Ataca com frequência pela direita e ajuda a bloquear os ataques adversários pela ponta."],
  libero: ["Líbero", "Especialista em recepção e defesa. Usa uniforme diferente e pode substituir um central na linha de trás. No modelo da quadra, o central volta quando é a vez dele sacar."],
};
const court = document.querySelector(".position-court");
const courtOptions = [...document.querySelectorAll(".position-options [data-position]")];
const courtModes = [...document.querySelectorAll("[data-court-mode]")];
const rotationBar = document.querySelector(".rotation-bar");
const rotationStatus = document.querySelector("#rodizio-etapa");
const rotationServer = document.querySelector("#rodizio-saque");
const courtHint = document.querySelector("#quadra-instrucao");
const roleDetails = document.querySelector("#funcoes-detalhe");
const attackDemo = document.querySelector("#jogada-ataque");
const attackDetails = document.querySelector("#ataque-detalhe");
const attackButtons = [...attackDemo.querySelectorAll("[data-attack-step]")];
const attackRoutes = [...attackDemo.querySelectorAll(".attack-route")];
const attackPlayers = [...attackDemo.querySelectorAll(".attack-player")];
const attackTitle = document.querySelector("#ataque-titulo");
const attackText = document.querySelector("#ataque-texto");
const attackCount = document.querySelector("#ataque-contagem");
const attackSteps = [
  "O líbero recebe o saque e direciona a bola para o levantador, perto da rede.",
  "No segundo toque, o levantador manda a bola para o ponteiro, na entrada da rede.",
  "No terceiro toque, o ponteiro salta e ataca por cima da rede, buscando um espaço livre na quadra adversária.",
];

const rotationOrder = [1, 6, 5, 4, 3, 2];
const playersOnCourt = ["levantador", "central", "ponteiro", "oposto", "central", "ponteiro"].map(role => {
  const button = element("button", "", "court-player");
  button.type = "button";
  button.setAttribute("aria-controls", "posicao-detalhe");
  button.addEventListener("click", () => showPosition(button.dataset.position));
  court.querySelector(".court-players").append(button);
  return { role, button };
});
let currentMode = "funcoes";
let currentRole = "levantador";
let rotation = 0;

function highlightRole() {
  for (const button of [...courtOptions, ...playersOnCourt.map(({ button }) => button)]) {
    button.setAttribute("aria-pressed", String(button.dataset.position === currentRole));
  }
}

function placePlayers() {
  const step = currentMode === "rodizio" ? rotation : 0;
  playersOnCourt.forEach(({ role, button }, index) => {
    const zone = rotationOrder[(index + step) % rotationOrder.length];
    const onCourt = role === "central" && (zone === 5 || zone === 6) ? "libero" : role;
    const [name] = roles[onCourt];
    button.dataset.zone = zone;
    button.dataset.position = onCourt;
    button.textContent = name;
    button.setAttribute("aria-label", `${name} na posição ${zone}`);
    if (zone === 1) rotationServer.textContent = `Posição 1 (saque) · ${name}`;
  });
  rotationStatus.textContent = `${rotation + 1} de ${rotationOrder.length}`;
  highlightRole();
}

function showPosition(key) {
  currentRole = key;
  const [name, description] = roles[key];
  document.querySelector("#posicao-nome").textContent = name;
  document.querySelector("#posicao-descricao").textContent = description;
  highlightRole();
}

function showAttackStep(step) {
  attackDemo.dataset.step = step;
  attackButtons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === step)));
  attackRoutes.forEach((route, index) => {
    route.classList.toggle("is-complete", index < step);
    route.classList.toggle("is-active", index === step);
    attackPlayers[index].classList.toggle("is-active", index === step);
  });
  attackTitle.textContent = attackButtons[step].textContent;
  attackText.textContent = attackSteps[step];
  attackCount.textContent = `Toque ${step + 1} de ${attackSteps.length}`;
}

attackButtons.forEach((button, index) => button.addEventListener("click", () => showAttackStep(index)));
courtOptions.forEach(button => button.addEventListener("click", () => showPosition(button.dataset.position)));
courtModes.forEach(button => button.addEventListener("click", () => {
  currentMode = button.dataset.courtMode;
  const showingAttack = currentMode === "ataque";
  courtModes.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
  rotationBar.hidden = currentMode !== "rodizio";
  rotationServer.hidden = rotationBar.hidden;
  court.hidden = showingAttack;
  courtHint.hidden = showingAttack;
  roleDetails.hidden = showingAttack;
  attackDemo.hidden = !showingAttack;
  attackDetails.hidden = !showingAttack;
  if (showingAttack) {
    showAttackStep(0);
    return;
  }
  court.dataset.mode = currentMode;
  courtHint.textContent = currentMode === "rodizio"
    ? "Quando a equipe ganha o direito de sacar, os jogadores avançam uma posição no sentido horário."
    : "Toque em um jogador para conhecer a função.";
  placePlayers();
}));
rotationBar.querySelectorAll("[data-rotate]").forEach(button => button.addEventListener("click", () => {
  rotation = (rotation + Number(button.dataset.rotate) + rotationOrder.length) % rotationOrder.length;
  placePlayers();
}));
placePlayers();
showPosition("levantador");
