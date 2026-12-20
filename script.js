/* =========================================================
   ROVER — скрипти
   ========================================================= */

/* ---- НАЛАШТУВАННЯ (змініть під себе) ---------------------
   formEndpoint — адреса з Formspree, наприклад "https://formspree.io/f/xxxxxxx".
     Коли її вписати, форма надсилатиме заявки туди. У темі листа буде видно
     тему звернення, наприклад «[Інвестиції та фінансування] Заявка з сайту ROVER».
   contactEmail — пошта команди. Поки formEndpoint порожній, форма відкриває
     поштовий застосунок відвідувача з готовим листом на цю адресу.         */
const CONFIG = {
  formEndpoint: "https://formspree.io/f/xkjbzzga",
  contactEmail: "haimer.brend.shop.pr@gmail.com",
  // 15 березня 2027, 00:00 за Києвом (у березні до переходу на літній час це UTC+2)
  launchDate: "2027-03-15T00:00:00+02:00",
};

/* ---- Заставка ---- */
(() => {
  const intro = document.getElementById("intro");
  if (!intro) return;
  const remove = () => intro.remove();
  intro.addEventListener("animationend", (e) => { if (e.target === intro) remove(); });
  intro.addEventListener("click", remove);          // клік пропускає заставку
  setTimeout(remove, 4000);                         // страховка
})();

/* ---- Мобільне меню ---- */
(() => {
  const burger = document.getElementById("burger");
  const nav = document.getElementById("nav");
  if (!burger || !nav) return;
  const toggle = (open) => {
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
  };
  burger.addEventListener("click", () => toggle(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
})();

/* ---- Таймер зворотного відліку ---- */
(() => {
  const root = document.getElementById("countdown");
  if (!root) return;
  const target = new Date(CONFIG.launchDate).getTime();
  const num = (u) => root.querySelector(`[data-unit="${u}"]`);
  const lbl = (u) => root.querySelector(`[data-label="${u}"]`);
  const words = {
    days: ["день", "дні", "днів"],
    hours: ["година", "години", "годин"],
    minutes: ["хвилина", "хвилини", "хвилин"],
    seconds: ["секунда", "секунди", "секунд"],
  };
  const plural = (n, [one, few, many]) => {
    const n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  };
  const pad = (n) => String(n).padStart(2, "0");

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      root.hidden = true;
      document.getElementById("countdownDone").hidden = false;
      return;
    }
    const s = Math.floor(diff / 1000);
    const values = {
      days: Math.floor(s / 86400),
      hours: Math.floor((s % 86400) / 3600),
      minutes: Math.floor((s % 3600) / 60),
      seconds: s % 60,
    };
    for (const u in values) {
      const v = values[u];
      const text = u === "days" ? String(v) : pad(v);
      const el = num(u);
      if (el.textContent !== text) el.textContent = text;
      lbl(u).textContent = plural(v, words[u]);
    }
    setTimeout(tick, (diff % 1000) || 1000);  // оновлення точно на межі секунди
  }
  tick();
})();

/* ---- Розгортання: питання та відповіді ---- */
(() => {
  document.querySelectorAll(".faq__q").forEach((btn) => {
    const panel = btn.closest(".faq__item").querySelector(".collapse");
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      panel.classList.toggle("is-open", open);
    });
  });
})();

/* ---- Технологія ROVER: 3D вантажиться, коли користувач догортає до блоку ---- */
(() => {
  const panel = document.getElementById("tech");
  if (!panel) return;
  const load = () => {
    const s = document.createElement("script");
    s.src = "tech3d.js";
    s.onerror = () => {
      // не вдалося завантажити 3D-код — показуємо просте зображення
      panel.querySelector(".viewer__status").hidden = true;
      panel.querySelector(".viewer__fallback").hidden = false;
    };
    document.body.appendChild(s);
  };
  let done = false;
  const near = () => panel.getBoundingClientRect().top < innerHeight + 600; // трохи заздалегідь
  const check = () => {
    if (done || !near()) return;
    done = true;
    removeEventListener("scroll", check);
    removeEventListener("resize", check);
    load();
  };
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check);
  check();
})();

/* ---- Кнопки, що відкривають форму з потрібною темою ---- */
(() => {
  const topic = document.getElementById("topic");
  document.querySelectorAll("[data-topic]").forEach((a) => {
    a.addEventListener("click", () => {
      if (topic) topic.value = a.dataset.topic;
    });
  });
})();

/* ---- Форма зворотного зв'язку ---- */
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const SUCCESS = "Дякуємо за звернення! Ваша заявка успішно надіслана. Команда ROVER зв’яжеться з вами найближчим часом.";
  const msg = form.querySelector(".form__msg");
  const btn = form.querySelector('button[type="submit"]');
  const setMsg = (text, type) => { msg.textContent = text; msg.className = `form__msg is-${type}`; };

  function validate() {
    let firstBad = null;
    form.querySelectorAll("input, select, textarea").forEach((el) => {
      if (el.classList.contains("hp")) return;
      let ok = el.checkValidity();
      if (ok && el.type === "email" && el.value) ok = EMAIL_RE.test(el.value.trim());
      el.classList.toggle("is-invalid", !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    return firstBad;
  }
  const errorText = (el) =>
    el.type === "email" ? "Перевірте адресу електронної пошти." :
    el.type === "tel" ? "Перевірте номер телефону." :
    "Будь ласка, заповніть обов’язкові поля.";

  // Дані з чіткими підписами українською — так вони виглядатимуть у листі
  function collect() {
    const f = new FormData(form);
    const v = (k) => String(f.get(k) || "").trim();
    return {
      topic: v("topic"), name: v("name"), email: v("email"),
      phone: v("phone") || "—", message: v("message"),
    };
  }

  form.addEventListener("input", (e) => e.target.classList.remove("is-invalid"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.querySelector(".hp").value) return; // бот
    const bad = validate();
    if (bad) { setMsg(errorText(bad), "error"); bad.focus(); return; }
    const d = collect();
    const subject = `[${d.topic}] Заявка з сайту ROVER — ${d.name}`;

    // Поки Formspree не підключено — відкриваємо пошту з готовим листом
    if (!CONFIG.formEndpoint) {
      if (!CONFIG.contactEmail) {
        setMsg("Прийом заявок ще налаштовується. Будь ласка, спробуйте трохи згодом.", "error");
        return;
      }
      const body = [
        `Тема звернення: ${d.topic}`, `Ім’я: ${d.name}`, `Email: ${d.email}`,
        `Телефон: ${d.phone}`, "", d.message,
      ].join("\n");
      window.location.href = `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setMsg("Відкрили вашу пошту з готовим листом — просто натисніть «Надіслати».", "ok");
      return;
    }

    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = "Надсилаємо…";
    try {
      const data = new FormData();
      data.append("_subject", subject);           // тема листа у Formspree
      data.append("Тема звернення", d.topic);
      data.append("Ім’я", d.name);
      data.append("email", d.email);              // Formspree підставить як адресу для відповіді
      data.append("Телефон", d.phone);
      data.append("Повідомлення", d.message);
      const res = await fetch(CONFIG.formEndpoint, {
        method: "POST", body: data, headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setMsg(SUCCESS, "ok");
    } catch {
      setMsg("Не вдалося надіслати заявку. Перевірте з’єднання та спробуйте ще раз.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });
})();

/* ---- Рік у футері ---- */
document.getElementById("year").textContent = new Date().getFullYear();

/* =========================================================
   Інвестори: поява блоків, лічильники, калькулятор
   ========================================================= */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (n) => Math.round(n).toLocaleString("uk-UA");
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // плавний лічильник від from до to
  function countTo(el, to, dur = 1400, from = 0) {
    cancelAnimationFrame(el._raf);
    clearTimeout(el._t);
    if (reduce) { el.textContent = fmt(to); return; }
    el._t = setTimeout(() => { cancelAnimationFrame(el._raf); el.textContent = fmt(to); }, dur + 250); // страховка: кінцеве значення гарантоване
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      el.textContent = fmt(from + (to - from) * ease(p));
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }

  /* ---- Калькулятор ---- */
  const calc = document.getElementById("calc");
  let calcPlayed = false, calcRender = null;
  if (calc) {
    const $ = (id) => document.getElementById(id);
    const rA = $("rAmount"), rR = $("rRate"), rY = $("rYears"), total = $("cTotal"), chart = $("chart"), preset = $("calcPreset");
    const bars = [];
    for (let i = 0; i < 5; i++) {
      const b = document.createElement("div");
      b.className = "bar";
      b.innerHTML = `<div class="bar__track"><span class="bar__val"></span><i class="bar__fill"></i></div><span class="bar__lbl">${i ? "Рік " + i : "Внесок"}</span>`;
      b.style.setProperty("--k", i);
      chart.appendChild(b);
      bars.push(b);
    }
    const yWord = (y) => `${y} ${y === 1 ? "рік" : "роки"}`;
    const short = (v) => (v / 1000).toLocaleString("uk-UA", { maximumFractionDigits: 1 }) + "к";
    let shown = 0;

    calcRender = (animate = true) => {
      const A = +rA.value, rate = +rR.value, y = +rY.value;
      const vals = Array.from({ length: y + 1 }, (_, i) => A * Math.pow(1 + rate / 100, i));
      const end = vals[y];
      [rA, rR, rY].forEach((el) => el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min)) * 100 + "%"));
      $("oAmount").textContent = fmt(A) + " USD";
      $("oRate").textContent = String(rate).replace(".", ",") + "% річних";
      $("oYears").textContent = yWord(y);
      $("cYears").textContent = yWord(y);
      $("cGain").textContent = "+" + fmt(end - A) + " USD";
      $("cX").textContent = "×" + (end / A).toFixed(1).replace(".", ",");
      if (animate) countTo(total, end, calcPlayed ? 600 : 1800, calcPlayed ? shown : 0);
      else total.textContent = fmt(end);
      shown = end;
      bars.forEach((b, i) => {
        const on = i <= y;
        b.classList.toggle("is-off", !on);
        b.style.setProperty("--h", on && animate ? (vals[i] / end) * 100 : 0);
        b.querySelector(".bar__val").textContent = on ? short(vals[i]) : "";
      });
      preset.classList.toggle("is-on", A === 11000 && rate === 19 && y === 4);
    };
    [rA, rR, rY].forEach((el) => el.addEventListener("input", () => calcRender(true)));
    preset.addEventListener("click", () => { rA.value = 11000; rR.value = 19; rY.value = 4; calcRender(true); });
    calcRender(false); // початковий стан без анімації; анімація запуститься при появі на екрані
  }

  /* ---- Поява блоків ---- */
  document.querySelectorAll("#investors .cards .card, #investors .invest-grid .panel, #investors .funding, #investors .cta-block").forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--d", (i % 4) * 0.09 + "s");
  });
  document.querySelectorAll("#investors .terms .term").forEach((el, i) => el.style.setProperty("--d", i * 0.12 + "s"));

  const onIn = (el) => {
    el.classList.add("is-in");
    el.querySelectorAll("[data-count]").forEach((n) => countTo(n, +n.dataset.count, 1600));
    if (el === calc && !calcPlayed) { calcPlayed = true; calcRender(true); }
  };
  const items = document.querySelectorAll(".reveal");
  if (reduce) {
    items.forEach(onIn);
    if (calc && !calcPlayed) { calcPlayed = true; calcRender(true); }
  } else {
    // показуємо блок, коли він заходить у нижню частину екрана
    let pending = Array.from(items);
    const check = () => {
      pending = pending.filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight * 0.88 && r.bottom > 0) { onIn(el); return false; }
        return true;
      });
      if (!pending.length) { removeEventListener("scroll", check); removeEventListener("resize", check); }
    };
    addEventListener("scroll", check, { passive: true });
    addEventListener("resize", check);
    check();
  }
})();

/* ---- Дорожня карта: робот їде за прокруткою ---- */
(() => {
  const road = document.getElementById("road");
  if (!road) return;
  const pins = [...road.querySelectorAll(".road__pin")];
  const stages = [...road.querySelectorAll(".stage")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // скільки днів до старту
  const days = document.getElementById("roadDays");
  if (days) {
    const left = Math.ceil((new Date(CONFIG.launchDate).getTime() - Date.now()) / 86400000);
    const w = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? "день" : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? "дні" : "днів"; };
    days.textContent = left > 0 ? `${left} ${w(left)}` : "ROVER вже стартував";
  }

  let cur = 0, target = 0, raf = 0;
  const calc = () => {
    const top = road.getBoundingClientRect().top;
    target = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.92 - top) / (innerHeight * 0.6)));
  };
  const paint = () => {
    road.style.setProperty("--p", cur.toFixed(4));
    pins.forEach((p) => p.classList.toggle("is-on", cur >= +p.style.getPropertyValue("--x") - 0.01));
    stages.forEach((s) => s.classList.toggle("is-on", cur >= +s.dataset.x - 0.01));
  };
  const loop = () => {
    const d = target - cur;
    cur += Math.abs(d) < 0.0008 ? d : d * 0.1;
    paint();
    road.classList.toggle("is-moving", Math.abs(d) > 0.004);
    raf = Math.abs(target - cur) > 0.0001 ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { calc(); if (!raf) raf = requestAnimationFrame(loop); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  calc(); cur = target; paint();
})();
