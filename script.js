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
