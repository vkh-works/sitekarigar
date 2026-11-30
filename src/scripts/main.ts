import { getStatus, statusText } from "../lib/hours.mjs";

type Lang = "en" | "mr" | "hi";
type PhraseKey = "open" | "closed" | "closedToday" | "closedTomorrow" | "closedDay" | "formDemo" | "formSending" | "formSuccess" | "formError";

interface Payload {
  hours: unknown;
  form: { provider: "web3forms" | "formspree"; key: string; demo: boolean };
  phrases: Record<Lang, Record<PhraseKey, string>>;
  dayOn: Record<Lang, Record<string, string>>;
}

const data = JSON.parse(document.getElementById("sk-data")?.textContent || "{}") as Payload;
const langs: Lang[] = ["en", "mr", "hi"];

function currentLang(): Lang {
  const lang = document.documentElement.dataset.lang;
  return lang === "mr" || lang === "hi" ? lang : "en";
}

function paintHours() {
  const status = getStatus(new Date(), data.hours);
  for (const code of langs) {
    const text = statusText(status, data.phrases[code], data.dayOn[code]);
    document.querySelectorAll(`[data-status-lang="${code}"]`).forEach((node) => {
      node.textContent = text;
    });
  }
  document.querySelectorAll("[data-hours-status]").forEach((node) => {
    node.setAttribute("data-open", String(status.open));
  });
  document.querySelectorAll<HTMLElement>("[data-day]").forEach((row) => {
    row.classList.toggle("is-today", row.dataset.day === status.today);
  });
}

function applyLang(lang: Lang) {
  const root = document.documentElement;
  root.lang = lang;
  root.dataset.lang = lang;
  try {
    localStorage.setItem("sk-lang", lang);
  } catch {
    /* private mode */
  }
  const title = root.getAttribute(`data-title-${lang}`);
  if (title) document.title = title;
  document.querySelectorAll<HTMLImageElement>("[data-alt-en]").forEach((img) => {
    const next = img.getAttribute(`data-alt-${lang}`);
    if (next) img.alt = next;
  });
  document.querySelectorAll<HTMLIFrameElement>("[data-title-en]").forEach((frame) => {
    const next = frame.getAttribute(`data-title-${lang}`);
    if (next) frame.title = next;
  });
  document.querySelectorAll<HTMLButtonElement>("[data-set-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.setLang === lang));
  });
  document.querySelectorAll<HTMLAnchorElement>("[data-wa]").forEach((link) => {
    const message = link.getAttribute(`data-msg-${lang}`);
    if (message && link.dataset.wa) {
      link.href = `https://wa.me/${link.dataset.wa}?text=${encodeURIComponent(message)}`;
    }
  });
  paintHours();
}

function setupLightbox() {
  const dialog = document.querySelector<HTMLDialogElement>("#lightbox");
  const image = dialog?.querySelector("img");
  const shots = [...document.querySelectorAll<HTMLButtonElement>(".shot")];
  if (!dialog || !image || !shots.length || typeof dialog.showModal !== "function") return;
  let index = 0;
  const show = (next: number) => {
    index = (next + shots.length) % shots.length;
    const shot = shots[index];
    const lang = currentLang();
    const caption = shot.querySelector(`.t[lang="${lang}"]`)?.textContent?.trim() || "";
    image.src = shot.dataset.full || "";
    image.alt = caption;
    const title = document.getElementById("lb-title");
    if (title) title.textContent = caption || "Photo";
    if (!dialog.open) dialog.showModal();
  };
  shots.forEach((shot, shotIndex) => {
    shot.addEventListener("click", () => show(shotIndex));
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelector("[data-lb='close']")?.addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-lb='next']")?.addEventListener("click", () => show(index + 1));
  dialog.querySelector("[data-lb='prev']")?.addEventListener("click", () => show(index - 1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      show(index + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(index - 1);
    }
  });
}

function setupMap() {
  const map = document.querySelector<HTMLElement>("[data-map]");
  const frame = map?.querySelector("iframe");
  if (!map || !frame?.dataset.src) return;
  const load = () => {
    if (!frame.getAttribute("src")) frame.src = frame.dataset.src || "";
    frame.addEventListener("load", () => map.classList.add("is-loaded"), { once: true });
  };
  if (!("IntersectionObserver" in window)) {
    load();
    return;
  }
  const watcher = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        load();
        watcher.disconnect();
      }
    },
    { rootMargin: "280px" },
  );
  watcher.observe(map);
}

function setFormMessage(key: PhraseKey) {
  const status = document.querySelector<HTMLElement>("[data-form-status]");
  if (!status) return;
  status.hidden = false;
  for (const code of langs) {
    const slot = status.querySelector(`[data-form-lang="${code}"]`);
    if (slot) slot.textContent = data.phrases[code][key];
  }
}

function setupForm() {
  const form = document.querySelector<HTMLFormElement>("#enquiry");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const bot = form.querySelector<HTMLInputElement>("[name=botcheck]");
    if (bot?.checked) {
      setFormMessage("formSuccess");
      return;
    }
    if (data.form.demo) {
      setFormMessage("formDemo");
      return;
    }
    const button = form.querySelector<HTMLButtonElement>("[type=submit]");
    if (button) button.disabled = true;
    setFormMessage("formSending");
    const endpoint =
      data.form.provider === "formspree"
        ? `https://formspree.io/f/${data.form.key}`
        : "https://api.web3forms.com/submit";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });
      if (!response.ok) throw new Error("request failed");
      setFormMessage("formSuccess");
      form.reset();
    } catch {
      setFormMessage("formError");
    } finally {
      if (button) button.disabled = false;
    }
  });
}

function setupHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const tick = () => header.classList.toggle("is-stuck", window.scrollY > 8);
  tick();
  window.addEventListener("scroll", tick, { passive: true });
}

document.querySelectorAll<HTMLButtonElement>("[data-set-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    const lang = button.dataset.setLang;
    if (lang === "en" || lang === "mr" || lang === "hi") applyLang(lang);
  });
});

applyLang(currentLang());
setupHeader();
setupLightbox();
setupMap();
setupForm();
