// Lista de lançamento, no Supabase do SportHub. A chave é a pública (anon): entra na lista, não lê a lista.
// Chave vazia = nada é enviado, e o formulário avisa isso para quem tentar.
const LISTA_URL = "https://sporthub-api.srv1479955.hstgr.cloud/rest/v1/rpc/join_launch_list";
const LISTA_CHAVE = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzk3OTE0MjM3LCJleHAiOjE5NTU1OTQyMzd9.rXQu2y4nTvNKIvekTp2mmbE1w67SdqFj5E0hOs_jrlo";

// Visitas, origem, cadastros e erros, no PostHog (nuvem na Europa). A chave é a pública do projeto (phc_...).
// Chave vazia = nada é medido.
const POSTHOG_CHAVE = "";

if (POSTHOG_CHAVE) {
  const medidor = document.createElement("script");
  medidor.src = "https://eu-assets.i.posthog.com/static/array.js";
  medidor.async = true;
  medidor.crossOrigin = "anonymous";
  medidor.onload = () =>
    globalThis.posthog.init(POSTHOG_CHAVE, {
      api_host: "https://eu.i.posthog.com",
      defaults: "2026-08-30",
      // Nada fica guardado no navegador, e ninguém ganha perfil.
      persistence: "memory",
      person_profiles: "never",
      capture_exceptions: true,
      // Só o necessário: sem gravar tela, cliques, mapas de calor nem pesquisas.
      autocapture: false,
      rageclick: false,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_product_tours: true,
      disable_conversations: true,
      advanced_disable_flags: true,
      before_send: (evento) => {
        if (evento) Object.assign(evento.properties, { projeto: "sporthub", ambiente: "site" });
        return evento;
      },
    });
  document.head.append(medidor);
}

const ESPORTES = [{"nome": "Basquete", "img": "basketball"}, {"nome": "Futebol", "img": "soccer"}, {"nome": "Vôlei", "img": "volleyball"}, {"nome": "Futsal", "img": "futsal"}, {"nome": "Tênis", "img": "tennis"}, {"nome": "Vôlei de praia", "img": "beach-volleyball"}, {"nome": "Padel", "img": "padel"}, {"nome": "Handebol", "img": "handball"}];
const QUADRAS = [{"esporte": 1, "gente": 0, "info": "Jogo hoje, 20h"}, {"esporte": 0, "gente": 3, "info": "Jogo hoje, 21h"}, {"esporte": 3, "gente": 0, "info": "Jogo amanhã, 9h30"}, {"esporte": 2, "gente": 6, "info": "Racha hoje, 18h"}, {"esporte": 4, "gente": 2, "info": "Aberta agora"}, {"esporte": 5, "gente": 0, "info": "Jogo sábado, 10h"}, {"esporte": 6, "gente": 4, "info": "Jogo hoje, 21h"}, {"esporte": 7, "gente": 0, "info": "Jogo domingo, 16h"}];

const $ = (id) => document.getElementById(id);
const hora = $("hora");
const botoes = [...document.querySelectorAll("[data-quadra]")];
const limite = (v) => Math.max(0, Math.min(1, v));
const calmo = matchMedia("(prefers-reduced-motion: reduce)");
let timer, frame, comLuz;

function mostrarHora(h) {
  const q = Math.round(h * 4) / 4;
  const min = Math.round((q % 1) * 60);
  const texto = Math.floor(q) + "h" + (min ? String(min).padStart(2, "0") : "");
  const escuro = h > 18.6;
  hora.value = q;
  hora.setAttribute("aria-valuetext", texto);
  $("relogio").textContent = texto;
  $("tarde").style.opacity = limite((h - 14.5) / 2.5);
  $("noite").style.opacity = limite((h - 17.9) / 1.6);
  $("hero").style.color = escuro ? "#F3F1EC" : "#1A1411";
  $("cta").style.background = escuro ? "#FF4A1C" : "#1A1411";
  $("cta").style.color = escuro ? "#1A1411" : "#F3F1EC";
  if (comLuz !== h >= 17) {
    comLuz = h >= 17;
    botoes.forEach((b, i) => {
      const src = `img/${ESPORTES[QUADRAS[i].esporte].img}-${comLuz ? "night" : "day"}.png`;
      b.querySelectorAll("img").forEach((img) => (img.src = src));
    });
  }
}

function parar() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
}

// Anoitece sozinho uma vez, até alguém mexer na hora.
function anoitecer() {
  const inicio = performance.now();
  const passo = (agora) => {
    const p = limite((agora - inicio) / 4500);
    mostrarHora(17.5 + 3 * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2));
    if (p < 1) frame = requestAnimationFrame(passo);
  };
  frame = requestAnimationFrame(passo);
}

hora.addEventListener("input", () => {
  parar();
  mostrarHora(Number(hora.value));
});

botoes.forEach((b, i) =>
  b.addEventListener("click", () => {
    const { esporte, gente, info } = QUADRAS[i];
    botoes.forEach((x) => {
      x.setAttribute("aria-pressed", x === b);
      x.style.transform = `translate(-50%, -82%) scale(${x === b ? 1.22 : 1})`;
    });
    $("q-foto").src = `img/${ESPORTES[esporte].img}-game.jpg`;
    $("q-nome").textContent = "Quadra de " + ESPORTES[esporte].nome.toLowerCase();
    $("q-gente").textContent = gente ? gente + " pessoas agora" : "Ninguém agora";
    $("q-info").textContent = info;
  }),
);

document.querySelectorAll(".w").forEach((b) =>
  b.addEventListener("click", () => b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true")),
);

$("lista").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const aviso = $("aviso");
  const botao = form.querySelector("button");
  if (!LISTA_CHAVE) {
    aviso.textContent = "Prévia: seu e-mail não foi salvo.";
    return;
  }
  botao.disabled = true;
  aviso.textContent = "Enviando...";
  try {
    const r = await fetch(LISTA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: LISTA_CHAVE },
      body: JSON.stringify({ p_email: form.email.value.trim() }),
    });
    if (!r.ok) throw new Error(String(r.status));
    form.reset();
    // Só conta que alguém entrou; o e-mail não vai junto. Sem o PostHog (bloqueado ou fora do ar), nada muda.
    globalThis.posthog?.capture?.("Entrou na lista");
    aviso.textContent = "Pronto. A gente avisa no lançamento.";
  } catch {
    aviso.textContent = "Não deu certo. Tente de novo.";
  } finally {
    botao.disabled = false;
  }
});

mostrarHora(17.5);
if (!calmo.matches) timer = setTimeout(anoitecer, 2600);
