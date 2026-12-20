/* =========================================================
   ROVER — інтерактивна 3D-модель робота
   Завантажується лише при першому розкритті блоку «Технологія ROVER».
   Three.js підтягується з cdnjs (версія 0.187.0, див. importmap в index.html).
   ========================================================= */
(async () => {
  const viewer = document.getElementById("viewer");
  if (!viewer || window.__roverTech3d) return;  // захист від повторного запуску
  window.__roverTech3d = true;
  const $ = (s) => viewer.parentElement.querySelector(s);
  const statusEl = viewer.querySelector(".viewer__status");
  const fallbackEl = viewer.querySelector(".viewer__fallback");
  const zoomEl = viewer.querySelector(".viewer__zoom");
  const hintEl = viewer.querySelector(".viewer__hint");
  const info = $(".part-info");
  const titleEl = document.getElementById("partTitle");
  const textEl = document.getElementById("partText");
  const listEl = document.getElementById("partList");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Деталі робота: назва, пояснення, кут огляду ---- */
  const PARTS = [
    { id: "lidar", name: "Лідар", view: [0.6, 0.85],
      text: "Лазерний датчик на самій верхівці робота. Він сканує простір довкола, допомагаючи бачити тротуари, перешкоди та будувати карту оточення." },
    { id: "upper", name: "Верхній відсік", view: [0.8, 0.95],
      text: "Модуль над передньою частиною. Тут розміщується електроніка, що відповідає за навігацію та керування, а також кріплення лідара й камер." },
    { id: "cameras", name: "Камери", view: [1.35, 1.2],
      text: "Камери дивляться вперед і передають роботу зображення того, що відбувається на шляху. Разом із лідаром вони допомагають орієнтуватися в міському середовищі." },
    { id: "front", name: "Передня частина", view: [1.3, 1.25],
      text: "«Обличчя» ROVER. Передня частина першою зустрічає дорогу: тут зосереджені датчики, що дивляться вперед, і світлові індикатори." },
    { id: "leds", name: "Світлодіоди", view: [1.05, 1.2],
      text: "Вертикальні світлові смуги спереду та задні ліхтарі роблять робота помітним для пішоходів і показують, що він працює." },
    { id: "ledline", name: "LED-підсвітка кришки", view: [0.45, 1.05],
      text: "Тонка світлова смуга між корпусом і кришкою відсіку. Натисніть на неї, щоб змінити колір, або оберіть колір чи райдужний режим у панелі нижче." },
    { id: "number", name: "Бортовий номер", view: [0.05, 1.0],
      text: "Невелика табличка на даху, як шашка таксі. Кожен робот флоту має власний номер, щоб його легко було впізнати на вулиці." },
    { id: "sensors", name: "Датчики в бампері", view: [1.45, 1.3],
      text: "Невеликі датчики в передньому бампері допомагають помічати перешкоди поруч із роботом." },
    { id: "cargo", name: "Відсік для їжі", view: [0.2, 1.15],
      text: "Закритий відсік, у якому замовлення прямує від закладу до клієнта. Заклад кладе туди страви, а клієнт забирає їх, коли робот прибуде." },
    { id: "lid", name: "Кришка відсіку", view: [-0.3, 0.8],
      text: "Кришка відкривається під час доставки: заклад кладе замовлення, а клієнт його забирає. Натисніть на кришку, щоб відкрити або закрити її." },
    { id: "order", name: "Замовлення", view: [-0.35, 0.85],
      text: "Так виглядає замовлення всередині відсіку. Відкрийте кришку, і воно виринає. Натисніть на кришку або кнопку «Відкрити кришку»." },
    { id: "wheels", name: "Колеса", view: [0.35, 1.38],
      text: "Шість коліс із рельєфним протектором дають роботу стійкість під час руху міськими тротуарами. Натисніть на колесо, щоб робот поїхав." },
    { id: "chassis", name: "Шасі", view: [0.1, 1.4],
      text: "Нижня платформа, яка об’єднує колеса, живлення та всі модулі робота в єдину конструкцію." },
    { id: "flag", name: "Прапорець", view: [-0.5, 1.0],
      text: "Робить робота помітнішим серед пішоходів і нагадує, що ROVER — український проєкт." },
  ];
  const byId = Object.fromEntries(PARTS.map((p) => [p.id, p]));

  /* ---- Список деталей (працює і без 3D) ---- */
  let selectHandler = null;
  PARTS.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "part-chip";
    b.textContent = p.name;
    b.dataset.part = p.id;
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("role", "listitem");
    b.addEventListener("click", () => select(p.id, true));
    listEl.appendChild(b);
  });

  function showInfo(id) {
    const p = byId[id];
    listEl.querySelectorAll(".part-chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.part === id)));
    if (!p) {
      titleEl.textContent = "Оберіть деталь";
      textEl.textContent = "Натисніть на будь-яку частину робота або оберіть її зі списку нижче.";
      return;
    }
    titleEl.textContent = p.name;
    textEl.textContent = p.text;
    info.classList.remove("is-flash");
    void info.offsetWidth;
    info.classList.add("is-flash");
  }
  function select(id, fromList) {
    showInfo(id);
    if (selectHandler) selectHandler(id, fromList);
  }

  let failed = false;
  function showFallback() {
    if (failed) return;
    failed = true;
    statusEl.hidden = true;
    zoomEl.hidden = true;
    hintEl.hidden = true;
    viewer.querySelector("canvas")?.remove();
    fallbackEl.hidden = false;
    viewer.style.touchAction = "auto";
  }
  window.addEventListener("rover:tech-fail", showFallback);

  /* ---- Перевірка WebGL і завантаження Three.js ---- */
  const hasWebGL = (() => {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch { return false; }
  })();
  if (!hasWebGL) return showFallback();

  let THREE;
  try {
    THREE = await import("three");
  } catch (err) {
    console.warn("ROVER 3D: не вдалося завантажити Three.js", err);
    return showFallback();
  }

  try {
    await document.fonts?.load?.("700 80px Unbounded");
  } catch { /* не критично */ }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (err) {
    console.warn("ROVER 3D: WebGL недоступний", err);
    return showFallback();
  }

  /* ---- Сцена ---- */
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  viewer.prepend(renderer.domElement);
  renderer.domElement.setAttribute("aria-label", "3D-модель робота ROVER. Деталі можна обрати також зі списку поруч.");
  renderer.domElement.setAttribute("role", "img");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(0xe4ecff, 0x15181d, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(2.5, 4.5, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 12 });
  key.shadow.radius = 4;
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fb4ff, 0.9);
  rim.position.set(-3, 2.5, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6);
  fill.position.set(-2, 1, 3);
  scene.add(fill);

  // Підлога: м'яка тінь + кругла «пляма»
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.32 }));
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);
  const blobTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, "rgba(120,150,200,0.28)");
    grd.addColorStop(1, "rgba(120,150,200,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.001;
  scene.add(blob);

  /* ---- Матеріали (кожна деталь має власні, щоб підсвічувати окремо) ---- */
  const M = {
    white: () => new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.42, metalness: 0.05 }),
    whiteLid: () => new THREE.MeshStandardMaterial({ color: 0xfafbfc, roughness: 0.35, metalness: 0.05 }),
    black: () => new THREE.MeshStandardMaterial({ color: 0x1d2025, roughness: 0.5, metalness: 0.25 }),
    dark: () => new THREE.MeshStandardMaterial({ color: 0x131518, roughness: 0.6, metalness: 0.2 }),
    gloss: () => new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.15, metalness: 0.4 }),
    tire: () => new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.92, metalness: 0 }),
    hub: () => new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.45, metalness: 0.55 }),
    led: () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe6f4ff, emissiveIntensity: 2.4, roughness: 0.3 }),
    lens: () => new THREE.MeshStandardMaterial({ color: 0x0b1522, emissive: 0x1d4f8f, emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.7 }),
    ring: () => new THREE.MeshStandardMaterial({ color: 0x3a4049, roughness: 0.3, metalness: 0.6 }),
    pole: () => new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.4, metalness: 0.6 }),
    flagBlue: () => new THREE.MeshStandardMaterial({ color: 0x0057b7, roughness: 0.75, side: THREE.DoubleSide }),
    flagYellow: () => new THREE.MeshStandardMaterial({ color: 0xffd500, roughness: 0.75, side: THREE.DoubleSide }),
  };

  // Округлений паралелепіпед: w — довжина (x), h — висота (y), d — ширина (z)
  function rbox(w, h, d, r) {
    const b = r * 0.55, c = r * 0.45;
    const iw = w - 2 * b, ih = h - 2 * b;
    const s = new THREE.Shape();
    const x0 = -iw / 2, y0 = -ih / 2, x1 = iw / 2, y1 = ih / 2;
    s.moveTo(x0 + c, y0);
    s.lineTo(x1 - c, y0); s.quadraticCurveTo(x1, y0, x1, y0 + c);
    s.lineTo(x1, y1 - c); s.quadraticCurveTo(x1, y1, x1 - c, y1);
    s.lineTo(x0 + c, y1); s.quadraticCurveTo(x0, y1, x0, y1 - c);
    s.lineTo(x0, y0 + c); s.quadraticCurveTo(x0, y0, x0 + c, y0);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(d - 2 * b, 0.001), bevelEnabled: true,
      bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 6,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  }

  const robot = new THREE.Group();
  scene.add(robot);
  const partMeshes = {};
  function add(partId, geo, mat, pos, rot) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.part = partId;
    m.userData.baseEmissive = mat.emissive ? mat.emissive.clone() : null;
    m.userData.baseIntensity = mat.emissiveIntensity ?? 0;
    (partMeshes[partId] ||= []).push(m);
    return m;
  }
  const put = (parent, ...args) => { const m = add(...args); parent.add(m); return m; };

  /* Шасі */
  put(robot, "chassis", rbox(1.02, 0.1, 0.56, 0.04), M.dark(), [-0.04, 0.24, 0]);
  [-0.4, -0.12, 0.3].forEach((x) => [-1, 1].forEach((side) => {
    put(robot, "chassis", new THREE.BoxGeometry(0.08, 0.04, 0.1), M.hub(), [x, 0.2, side * 0.3]);
  }));

  /* Колеса */
  const wheels = [];
  const tireProfile = [
    [0.05, -0.046], [0.11, -0.05], [0.132, -0.04], [0.142, -0.018], [0.144, 0],
    [0.142, 0.018], [0.132, 0.04], [0.11, 0.05], [0.05, 0.046],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tireGeo = new THREE.LatheGeometry(tireProfile, 40);
  const treadGeo = new THREE.BoxGeometry(0.008, 0.056, 0.018);
  const hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.096, 32);
  const capGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.1, 20);
  [-0.4, -0.12, 0.3].forEach((x) => [-1, 1].forEach((side) => {
    const w = new THREE.Group();
    w.position.set(x, 0.145, side * 0.37);
    w.rotation.x = Math.PI / 2;
    put(w, "wheels", tireGeo, M.tire());
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      put(w, "wheels", treadGeo, M.tire(), [Math.cos(a) * 0.144, 0, Math.sin(a) * 0.144], [0, -a, 0]);
    }
    put(w, "wheels", hubGeo, M.hub());
    put(w, "wheels", capGeo, M.dark());
    robot.add(w);
    wheels.push(w);
  }));

  /* Текстури-наліпки, намальовані на canvas */
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const HEAD = "Unbounded, Arial Black, Arial, sans-serif";
  const decal = (tex, extra = {}) => new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, ...extra });

  /* Відсік для їжі (білий корпус) */
  put(robot, "cargo", rbox(0.58, 0.42, 0.66, 0.08), M.white(), [-0.27, 0.5, 0]);
  // темна «порожнина» зверху — видно, коли кришка відкрита
  put(robot, "cargo", rbox(0.46, 0.012, 0.54, 0.008), new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.8 }), [-0.29, 0.706, 0]);

  // Напис ROVER UKRAINE з обох боків
  const labelTex = canvasTex(1024, 160, (g, w, h) => {
    g.textBaseline = "middle";
    g.fillStyle = "#16191d";
    g.font = `700 92px ${HEAD}`;
    g.fillText("ROVER", 8, h / 2 + 4);
    const rw = g.measureText("ROVER ").width;
    g.font = `500 60px ${HEAD}`;
    g.fillStyle = "#3b4350";
    g.fillText("UKRAINE", 8 + rw, h / 2 + 6);
    const uw = g.measureText("UKRAINE").width;
    const fx = 8 + rw + uw + 22;
    g.fillStyle = "#0057b7"; g.fillRect(fx, 44, 56, 22);
    g.fillStyle = "#ffd500"; g.fillRect(fx, 66, 56, 22);
  });
  const labelGeo = new THREE.PlaneGeometry(0.44, 0.069);
  put(robot, "cargo", labelGeo, decal(labelTex), [-0.27, 0.49, 0.3305]);
  put(robot, "cargo", labelGeo, decal(labelTex), [-0.27, 0.49, -0.3305], [0, Math.PI, 0]);
  // синьо-жовта смужка внизу корпусу
  const stripeGeo = new THREE.PlaneGeometry(0.46, 0.012);
  [-1, 1].forEach((s) => {
    put(robot, "cargo", stripeGeo, new THREE.MeshStandardMaterial({ color: 0x0057b7, roughness: 0.6 }), [-0.27, 0.381, s * 0.3306], [0, s < 0 ? Math.PI : 0, 0]);
    put(robot, "cargo", stripeGeo, new THREE.MeshStandardMaterial({ color: 0xffd500, roughness: 0.6 }), [-0.27, 0.367, s * 0.3306], [0, s < 0 ? Math.PI : 0, 0]);
  });
  // задня панель із логотипом
  const rearTex = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = "#16191d"; g.font = `700 70px ${HEAD}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("ROVER", w / 2, h / 2 + 4);
  });
  put(robot, "cargo", new THREE.PlaneGeometry(0.24, 0.06), decal(rearTex), [-0.5605, 0.5, 0], [0, -Math.PI / 2, 0]);

  /* Тонка LED-смуга між корпусом і кришкою (колір змінюється) */
  function ringGeo(w, d, h, r, inset) {
    const rr = (s, W, D, R) => {
      const x0 = -W / 2, z0 = -D / 2, x1 = W / 2, z1 = D / 2;
      s.moveTo(x0 + R, z0); s.lineTo(x1 - R, z0); s.quadraticCurveTo(x1, z0, x1, z0 + R);
      s.lineTo(x1, z1 - R); s.quadraticCurveTo(x1, z1, x1 - R, z1); s.lineTo(x0 + R, z1);
      s.quadraticCurveTo(x0, z1, x0, z1 - R); s.lineTo(x0, z0 + R); s.quadraticCurveTo(x0, z0, x0 + R, z0);
      return s;
    };
    const outer = rr(new THREE.Shape(), w, d, r);
    outer.holes.push(rr(new THREE.Path(), w - inset * 2, d - inset * 2, Math.max(r - inset, 0.005)));
    const g = new THREE.ExtrudeGeometry(outer, { depth: h, bevelEnabled: false, curveSegments: 8 });
    g.rotateX(-Math.PI / 2);
    return g;
  }
  const ledGeo = ringGeo(0.575, 0.655, 0.006, 0.05, 0.03);
  const ledColors = new Float32Array(ledGeo.attributes.position.count * 3);
  ledGeo.setAttribute("color", new THREE.BufferAttribute(ledColors, 3));
  const ledLine = put(robot, "ledline", ledGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), [-0.27, 0.7105, 0]);
  ledLine.castShadow = false;
  // невидима ширша «зона натискання», щоб у тонку смугу було легко влучити пальцем
  const ledHit = put(robot, "ledline", ringGeo(0.6, 0.68, 0.032, 0.06, 0.05),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), [-0.27, 0.698, 0]);
  ledHit.castShadow = ledHit.receiveShadow = false;

  /* Кришка відсіку — шарнір спереду, піднімається задній край */
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-0.05, 0.7175, 0);
  robot.add(lidPivot);
  put(lidPivot, "lid", rbox(0.58, 0.055, 0.66, 0.03), M.whiteLid(), [-0.22, 0.0275, 0]);
  put(lidPivot, "lid", new THREE.BoxGeometry(0.4, 0.004, 0.5), M.white(), [-0.2, 0.0565, 0]); // рельєфна панель
  [-0.2, 0.2].forEach((z) => put(lidPivot, "lid", new THREE.CylinderGeometry(0.014, 0.014, 0.05, 16), M.hub(), [-0.02, 0.012, z], [Math.PI / 2, 0, 0])); // шарніри

  /* Бортовий номер на даху (як шашка таксі, тільки менша) */
  const numTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = "#101215"; g.fillRect(0, 0, w, h);
    const sq = 20, rows = 2;
    for (let r = 0; r < rows; r++) for (let x = 0; x < w / sq; x++) {
      g.fillStyle = (x + r) % 2 ? "#ffd500" : "#101215";
      g.fillRect(x * sq, h - (rows - r) * sq, sq, sq);
    }
    g.fillStyle = "#ffffff"; g.font = `700 86px ${HEAD}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("0001", w / 2, (h - rows * sq) / 2 + 6);
  });
  const sign = new THREE.Group();
  sign.position.set(-0.29, 0.055, 0);
  lidPivot.add(sign);
  put(sign, "number", rbox(0.15, 0.012, 0.05, 0.01), M.dark(), [0, 0.006, 0]);
  put(sign, "number", rbox(0.21, 0.066, 0.07, 0.016), M.black(), [0, 0.045, 0]);
  const numMat = () => decal(numTex, { emissive: 0xffffff, emissiveMap: numTex, emissiveIntensity: 0.55 });
  const numGeo = new THREE.PlaneGeometry(0.19, 0.0594);
  put(sign, "number", numGeo, numMat(), [0, 0.045, 0.0356]);
  put(sign, "number", numGeo, numMat(), [0, 0.045, -0.0356], [0, Math.PI, 0]);

  /* Передня частина (чорний корпус + «обличчя») */
  put(robot, "front", rbox(0.54, 0.5, 0.68, 0.1), M.black(), [0.21, 0.52, 0]);
  put(robot, "front", rbox(0.03, 0.32, 0.5, 0.025), M.gloss(), [0.478, 0.5, 0]);
  // бампер
  put(robot, "front", rbox(0.07, 0.06, 0.62, 0.025), M.dark(), [0.49, 0.305, 0]);
  // вентиляційні прорізи на боках
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 4; i++) put(robot, "front", new THREE.BoxGeometry(0.12, 0.012, 0.006), M.gloss(), [0.24, 0.4 + i * 0.028, s * 0.341]);
  });

  /* Датчики відстані в бампері */
  [-0.21, -0.07, 0.07, 0.21].forEach((z) => {
    put(robot, "sensors", new THREE.CylinderGeometry(0.013, 0.013, 0.012, 20), M.lens(), [0.526, 0.305, z], [0, 0, Math.PI / 2]);
  });

  /* Світлодіоди: дві вертикальні смуги спереду («очі») і задні ліхтарі */
  const eyes = [];
  [-1, 1].forEach((s) => {
    const eye = put(robot, "leds", rbox(0.02, 0.19, 0.035, 0.015), M.led(), [0.495, 0.52, s * 0.18]);
    eye.userData.baseZ = s * 0.18;
    eyes.push(eye);
    put(robot, "leds", rbox(0.012, 0.03, 0.1, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a2a, emissiveIntensity: 1.6, roughness: 0.3 }),
      [-0.562, 0.63, s * 0.19]);
  });

  /* Верхній відсік */
  put(robot, "upper", rbox(0.38, 0.12, 0.46, 0.05), M.black(), [0.2, 0.82, 0]);
  put(robot, "upper", rbox(0.22, 0.07, 0.26, 0.03), M.dark(), [0.2, 0.91, 0]);

  /* Лідар */
  put(robot, "lidar", new THREE.CylinderGeometry(0.072, 0.078, 0.12, 40), M.dark(), [0.2, 1.0, 0]);
  put(robot, "lidar", new THREE.CylinderGeometry(0.0745, 0.0745, 0.03, 40), M.ring(), [0.2, 1.02, 0]);
  put(robot, "lidar", new THREE.CylinderGeometry(0.06, 0.072, 0.025, 40), M.black(), [0.2, 1.072, 0]);

  /* Камери: пара на верхньому відсіку та пара на «обличчі» */
  const lensGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.02, 28);
  const camBodyGeo = rbox(0.03, 0.05, 0.16, 0.015);
  put(robot, "cameras", camBodyGeo, M.gloss(), [0.39, 0.82, 0]);
  [-0.045, 0.045].forEach((z) => put(robot, "cameras", lensGeo, M.lens(), [0.405, 0.82, z], [0, 0, Math.PI / 2]));
  [-0.06, 0.06].forEach((z) => {
    put(robot, "cameras", new THREE.CylinderGeometry(0.02, 0.02, 0.02, 24), M.lens(), [0.497, 0.38, z], [0, 0, Math.PI / 2]);
  });

  /* Усмішка з LED-дуги під «очима» */
  const smile = put(robot, "leds", new THREE.TorusGeometry(0.05, 0.0065, 8, 28, Math.PI), M.led(), [0.496, 0.47, 0], [0, Math.PI / 2, Math.PI]);

  /* Лідар, що крутиться: вікна-сканери на обертовій обичайці */
  const lidarSpin = new THREE.Group();
  lidarSpin.position.set(0.2, 1.0, 0);
  robot.add(lidarSpin);
  const scanMat = () => new THREE.MeshStandardMaterial({ color: 0x0b1522, emissive: 0x3d8bff, emissiveIntensity: 2.2, roughness: 0.2 });
  [1, -1].forEach((s) => put(lidarSpin, "lidar", new THREE.BoxGeometry(0.012, 0.025, 0.045), scanMat(), [s * 0.077, -0.005, 0]));

  /* Радар: кільце, що розходиться по землі */
  const ping = new THREE.Mesh(
    new THREE.RingGeometry(0.97, 1, 72),
    new THREE.MeshBasicMaterial({ color: 0x6fb0ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  ping.rotation.x = -Math.PI / 2;
  ping.position.set(0.05, 0.012, 0);
  scene.add(ping);

  /* Замовлення в відсіку: виринає, коли відкрита кришка */
  const orderTex = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = "#c9904f"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff"; g.font = `700 30px ${HEAD}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("Смачного!", w / 2, 66);
    g.fillStyle = "#0057b7"; g.fillRect(64, 104, 128, 10);
    g.fillStyle = "#ffd500"; g.fillRect(64, 114, 128, 10);
  });
  const order = new THREE.Group();
  order.position.set(-0.38, 0.712, 0);
  order.scale.setScalar(0.0001);
  order.visible = false;
  robot.add(order);
  put(order, "order", rbox(0.28, 0.12, 0.32, 0.025), new THREE.MeshStandardMaterial({ color: 0xc9904f, roughness: 0.75 }), [0, 0.06, 0]);
  put(order, "order", new THREE.BoxGeometry(0.29, 0.01, 0.08), new THREE.MeshStandardMaterial({ color: 0xb57c3d, roughness: 0.8 }), [0, 0.121, 0]); // стрічка
  const stickerGeo = new THREE.PlaneGeometry(0.2, 0.125);
  put(order, "order", stickerGeo, decal(orderTex), [0, 0.06, 0.1612]);
  put(order, "order", stickerGeo, decal(orderTex), [0, 0.06, -0.1612], [0, Math.PI, 0]);

  /* Дорога під роботом: з'являється й біжить, коли він їде */
  const roadTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#12161c"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(0, h / 2 - 6, w * 0.5, 12);
    g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(0, h * 0.2, w, 5); g.fillRect(0, h * 0.8, w, 5);
  });
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.repeat.set(4, 1);
  const fadeTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, "#fff"); grd.addColorStop(0.55, "#fff"); grd.addColorStop(1, "#000");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  fadeTex.colorSpace = THREE.NoColorSpace;
  const roadMat = new THREE.MeshBasicMaterial({ map: roadTex, alphaMap: fadeTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.0005;
  roadMesh.visible = false;
  scene.add(roadMesh);
  shadowFloor.position.y = 0.003;

  /* Прапорець */
  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.5, 0, -0.347);   // древко збоку, щоб не заважало кришці
  robot.add(flagPivot);
  put(flagPivot, "flag", new THREE.CylinderGeometry(0.008, 0.008, 1.0, 12), M.pole(), [0, 1.07, 0]);
  put(flagPivot, "flag", rbox(0.04, 0.06, 0.03, 0.01), M.dark(), [0, 0.6, 0.006]); // кріплення
  const flagCloth = new THREE.Group();
  flagCloth.position.set(0, 1.5, 0);
  flagPivot.add(flagCloth);
  const halfGeo = new THREE.PlaneGeometry(0.22, 0.07, 12, 1);
  const blue = put(flagCloth, "flag", halfGeo, M.flagBlue(), [0.11, 0.035, 0]);
  const yellow = put(flagCloth, "flag", halfGeo.clone(), M.flagYellow(), [0.11, -0.035, 0]);
  const flagBase = [blue, yellow].map((m) => Float32Array.from(m.geometry.attributes.position.array));

  robot.position.y = 0;
  robot.position.x = 0.02;

  /* ---- Камера та керування ---- */
  const target = new THREE.Vector3(0, 0.72, 0);
  const view = { theta: 0.75, phi: 1.15, dist: 3.1 };
  const goal = { theta: null, phi: null };
  const LIMITS = { phiMin: 0.35, phiMax: 1.5, distMin: 1.3, distMax: 5.2 };
  let baseDist = 3.1;
  let vel = 0;
  let autoRotate = !reduceMotion;
  let interacted = false;

  function updateCamera() {
    view.phi = Math.min(LIMITS.phiMax, Math.max(LIMITS.phiMin, view.phi));
    view.dist = Math.min(LIMITS.distMax, Math.max(LIMITS.distMin, view.dist));
    const sp = Math.sin(view.phi);
    camera.position.set(
      target.x + view.dist * sp * Math.sin(view.theta),
      target.y + view.dist * Math.cos(view.phi),
      target.z + view.dist * sp * Math.cos(view.theta)
    );
    camera.lookAt(target);
  }

  function resize() {
    const w = viewer.clientWidth, h = viewer.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // На вузьких екранах відсуваємо камеру, щоб робот повністю вміщався
    const newBase = camera.aspect < 1.2 ? 3.1 * (1.2 / camera.aspect) * 0.92 : 3.1;
    view.dist *= newBase / baseDist;
    baseDist = newBase;
    LIMITS.distMax = baseDist * 1.9;
    camera.updateProjectionMatrix();
    updateCamera();
  }
  new ResizeObserver(resize).observe(viewer);

  function stopAuto() {
    autoRotate = false;
    goal.theta = goal.phi = null;
    if (!interacted) {
      interacted = true;
      hintEl.classList.add("is-faded");
    }
  }

  /* ---- Вибір і підсвічування деталей ---- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let selected = null;
  let hovered = null;
  const HL = new THREE.Color(0xffc400);
  const HOVER = new THREE.Color(0x3d8bff);

  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const hit = raycaster.intersectObject(robot, true).find((h) => h.object.userData.part && seen(h.object));
    return hit ? hit.object.userData.part : null;
  }

  function paint(time) {
    const pulse = 0.55 + 0.25 * Math.sin(time * 0.006);
    for (const id in partMeshes) {
      for (const m of partMeshes[id]) {
        const mat = m.material;
        if (!mat.emissive) continue;
        if (id === selected) {
          mat.emissive.copy(HL);
          mat.emissiveIntensity = id === "leds" ? 2.6 : pulse;
        } else if (id === hovered) {
          mat.emissive.copy(HOVER);
          mat.emissiveIntensity = id === "leds" ? 2.4 : 0.3;
        } else {
          mat.emissive.copy(m.userData.baseEmissive);
          mat.emissiveIntensity = m.userData.baseIntensity;
        }
      }
    }
  }

  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /* ---- LED-підсвітка: кольори та райдужний режим ---- */
  const LED_MODES = [
    { id: "white", name: "Білий", css: "#eaf6ff", hex: 0xeaf6ff },
    { id: "blue", name: "Синій", css: "#3d8bff", hex: 0x3d8bff },
    { id: "yellow", name: "Жовтий", css: "#ffd500", hex: 0xffd500 },
    { id: "green", name: "Зелений", css: "#2bd67b", hex: 0x2bd67b },
    { id: "pink", name: "Рожевий", css: "#ff4fa3", hex: 0xff4fa3 },
    { id: "red", name: "Червоний", css: "#ff3b3b", hex: 0xff3b3b },
    { id: "ua", name: "Синьо-жовтий", css: "linear-gradient(#0057b7 50%, #ffd500 50%)" },
    { id: "rainbow", name: "Райдужний", css: "conic-gradient(red, orange, yellow, lime, cyan, blue, magenta, red)" },
    { id: "off", name: "Вимкнути", css: "#22262c" },
  ];
  let ledMode = "white";
  let lidOpen = false;
  const tmpC = new THREE.Color();
  const ledPos = ledGeo.attributes.position;
  const ledAngle = new Float32Array(ledPos.count);
  for (let i = 0; i < ledPos.count; i++) {
    ledAngle[i] = (Math.atan2(ledPos.getZ(i) / 0.655, ledPos.getX(i) / 0.575) / (Math.PI * 2) + 1) % 1;
  }
  function updateLed(now) {
    const mode = LED_MODES.find((m) => m.id === ledMode);
    const t = reduceMotion ? 0 : now * 0.00025;
    for (let i = 0; i < ledPos.count; i++) {
      if (ledMode === "rainbow") tmpC.setHSL((ledAngle[i] + t) % 1, 1, 0.55);
      else if (ledMode === "ua") tmpC.setHex(((ledAngle[i] + t) % 1) < 0.5 ? 0x2a7bff : 0xffd500);
      else if (ledMode === "off") tmpC.setHex(0x1a1d22);
      else tmpC.setHex(mode.hex);
      // трохи яскравіше за 1 — смуга «світиться»
      const k = ledMode === "off" ? 1 : 1.6;
      ledColors[i * 3] = tmpC.r * k; ledColors[i * 3 + 1] = tmpC.g * k; ledColors[i * 3 + 2] = tmpC.b * k;
    }
    ledGeo.attributes.color.needsUpdate = true;
  }

  // Панель керування: колір підсвітки + кришка
  const ctl = document.createElement("div");
  ctl.className = "led-ctl";
  ctl.innerHTML = `<p class="part-info__kicker">Колір LED-підсвітки</p><div class="swatches" role="group" aria-label="Колір LED-підсвітки"></div>
    <div class="ctl-btns"><button type="button" class="lid-btn">Відкрити кришку</button><button type="button" class="lid-btn drive-btn" aria-pressed="false">Поїхали</button></div>`;
  const sw = ctl.querySelector(".swatches");
  const lidBtn = ctl.querySelector(".lid-btn");
  LED_MODES.forEach((m) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (m.id === "off" ? " swatch--off" : "");
    b.style.background = m.css;
    b.title = m.name;
    b.setAttribute("aria-label", m.name);
    b.dataset.mode = m.id;
    b.addEventListener("click", () => setLed(m.id));
    sw.appendChild(b);
  });
  info.appendChild(ctl);
  function setLed(id) {
    ledMode = id;
    sw.querySelectorAll(".swatch").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === id)));
  }
  function setLid(open) {
    lidOpen = open;
    lidBtn.textContent = open ? "Закрити кришку" : "Відкрити кришку";
    lidBtn.setAttribute("aria-pressed", String(open));
  }
  lidBtn.addEventListener("click", () => setLid(!lidOpen));
  const driveBtn = ctl.querySelector(".drive-btn");
  driveBtn.addEventListener("click", () => setDrive(!driving));
  setLed("white");

  // Дотик до деталі в 3D: LED — наступний колір, кришка — відкрити/закрити
  function onTap(id) {
    if (id === "ledline") {
      const i = LED_MODES.findIndex((m) => m.id === ledMode);
      setLed(LED_MODES[(i + 1) % (LED_MODES.length - 1)].id); // по колу, без «вимкнути»
    }
    if (id === "lid" || id === "number") setLid(!lidOpen);
    if (id === "wheels" || id === "chassis") setDrive(!driving);
    if (id === "leds" || id === "front" || id === "cameras") happyUntil = performance.now() + 1500; // робот радіє
  }

  selectHandler = (id, fromList) => {
    selected = id;
    if (fromList && byId[id]) {
      // плавно повертаємо робота до обраної деталі
      autoRotate = false;
      const [t, p] = byId[id].view;
      goal.theta = view.theta + wrapAngle(t - view.theta);
      goal.phi = p;
    }
  };

  /* ---- Жести: обертання, щипок, коліщатко, тап ---- */
  const el = renderer.domElement;
  const pointers = new Map();
  const ptr = { x: 0, on: false }; // позиція курсора/дотику для «очей»
  let downInfo = null;
  let pinchStart = 0, pinchDist = 0;

  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
      vel = 0;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      pinchDist = view.dist;
      downInfo = null;
    }
    stopAuto();
  });

  el.addEventListener("pointermove", (e) => {
    const rc = el.getBoundingClientRect();
    ptr.x = ((e.clientX - rc.left) / rc.width) * 2 - 1;
    ptr.on = true;
    const p = pointers.get(e.pointerId);
    if (!p) {
      // наведення мишкою (без натискання)
      if (e.pointerType === "mouse") {
        const id = pick(e.clientX, e.clientY);
        if (id !== hovered) {
          hovered = id;
          viewer.classList.toggle("is-hovering", !!id);
        }
      }
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1) {
      if (downInfo) downInfo.moved += Math.abs(dx) + Math.abs(dy);
      if (!downInfo || downInfo.moved > 4) viewer.classList.add("is-dragging");
      view.theta -= dx * 0.009;
      view.phi -= dy * 0.006;
      vel = -dx * 0.009;
      updateCamera();
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart > 0) {
        view.dist = pinchDist * (pinchStart / d);
        updateCamera();
      }
    }
  });

  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    viewer.classList.remove("is-dragging");
    if (downInfo && pointers.size === 0) {
      const quick = performance.now() - downInfo.t < 450;
      if (downInfo.moved < 8 && quick) {
        vel = 0;
        const id = pick(e.clientX, e.clientY);
        if (id) { select(id, false); onTap(id); }
        else { selected = null; showInfo(null); }
      }
    }
    if (pointers.size === 0) downInfo = null;
    if (pointers.size === 1) {
      // після щипка продовжуємо обертання одним пальцем без стрибка
      downInfo = { x: 0, y: 0, t: 0, moved: 99 };
    }
  }
  el.addEventListener("pointerup", endPointer);
  el.addEventListener("pointercancel", endPointer);
  el.addEventListener("pointerleave", (e) => {
    ptr.on = false;
    if (e.pointerType === "mouse" && hovered) { hovered = null; viewer.classList.remove("is-hovering"); }
  });

  el.addEventListener("wheel", (e) => {
    e.preventDefault();
    stopAuto();
    view.dist *= 1 + Math.max(-0.3, Math.min(0.3, e.deltaY * 0.0012));
    updateCamera();
  }, { passive: false });

  zoomEl.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    stopAuto();
    const z = b.dataset.zoom;
    if (z === "in") view.dist *= 0.82;
    if (z === "out") view.dist *= 1.2;
    if (z === "reset") {
      goal.theta = view.theta + wrapAngle(0.75 - view.theta);
      goal.phi = 1.15;
      view.dist = baseDist;
      selected = null;
      showInfo(null);
    }
    updateCamera();
  });

  /* ---- Життя робота: очі, усмішка, їзда, лідар, радар, замовлення ---- */
  let driving = false;
  let happyUntil = 0;
  let speed = 0, nextBlink = 1500, blinkStart = -1000, lookSm = 0;
  let os = 0, ov = 0;                        // пружина «замовлення»
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();

  function setDrive(on) {
    driving = on;
    driveBtn.textContent = on ? "Зупинитись" : "Поїхали";
    driveBtn.setAttribute("aria-pressed", String(on));
    if (on) {
      // красивий ракурс для їзди
      autoRotate = false;
      goal.theta = view.theta + wrapAngle(0.95 - view.theta);
      goal.phi = 1.28;
      roadMesh.visible = true;
    }
  }

  function animateLife(now, dt) {
    const t = now * 0.001;
    speed += ((driving ? 1 : 0) - speed) * Math.min(1, dt * 2.6);

    // колеса, дорога
    wheels.forEach((w) => { w.rotation.y -= speed * dt * 9; });
    roadTex.offset.x += speed * dt * 0.55;
    roadMat.opacity = speed * 0.95;
    if (speed < 0.01 && !driving) roadMesh.visible = false;

    // підстрибування: їзда + радість після дотику
    const hap = Math.max(0, happyUntil - now) / 1500;
    const happy = hap > 0 || driving;
    const hop = Math.abs(Math.sin((1 - hap) * Math.PI * 3)) * 0.06 * hap;
    robot.position.y = Math.sin(t * 1.6) * 0.003 + Math.sin(t * 15) * 0.004 * speed + hop;

    // лідар крутиться, радар розходиться кільцем
    lidarSpin.rotation.y += dt * (2.4 + speed * 3.5);
    const k = (t % 3.4) / 3.4;
    ping.scale.setScalar(0.35 + k * 2.1);
    ping.material.opacity = 0.32 * (1 - k) * (1 - k);

    // очі: моргають, дивляться за курсором, радіють
    if (now > nextBlink) { blinkStart = now; nextBlink = now + 2200 + Math.random() * 3200; }
    const bp = now - blinkStart;
    const blink = bp < 170 ? 1 - Math.sin((bp / 170) * Math.PI) * 0.92 : 1;
    let look = 0;
    if (ptr.on && !happy) {
      vA.set(0.2, 0.5, 0).project(camera);
      vB.set(0.2, 0.5, 1).project(camera);
      look = Math.max(-1, Math.min(1, (ptr.x - vA.x) * 1.3)) * (Math.sign(vB.x - vA.x) || 1) * 0.022;
    }
    lookSm += (look - lookSm) * Math.min(1, dt * 8);
    const sy = happy ? 0.5 : blink;
    eyes.forEach((m) => {
      m.scale.y += (sy - m.scale.y) * Math.min(1, dt * 20);
      m.position.z = m.userData.baseZ + lookSm;
      m.position.y += ((happy ? 0.545 : 0.52) - m.position.y) * Math.min(1, dt * 14);
    });
    smile.scale.setScalar(smile.scale.x + ((happy ? 1.35 : 1) - smile.scale.x) * Math.min(1, dt * 10));

    // замовлення виринає з пружинкою, коли кришка відкрита
    const tgt = lidOpen && lidPivot.rotation.z < -0.6 ? 1 : 0;
    ov += (tgt - os) * 110 * dt;
    ov *= Math.exp(-9 * dt);
    os = Math.max(0, os + ov * dt);
    order.scale.setScalar(Math.max(os, 0.0001));
    order.visible = os > 0.02;
  }

  /* ---- Анімація ---- */
  let running = false;
  let last = performance.now();
  let visible = false;

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (autoRotate) view.theta += dt * 0.35;
    else if (Math.abs(vel) > 0.0001 && pointers.size === 0) { view.theta += vel; vel *= 0.92; }
    if (goal.theta !== null) {
      const k = Math.min(1, dt * 5);
      view.theta += (goal.theta - view.theta) * k;
      view.phi += (goal.phi - view.phi) * k;
      if (Math.abs(goal.theta - view.theta) < 0.001 && Math.abs(goal.phi - view.phi) < 0.001) goal.theta = goal.phi = null;
    }
    updateCamera();

    // прапорець майорить
    if (!reduceMotion) {
      const t = now * 0.004;
      [blue, yellow].forEach((m, i) => {
        const pos = m.geometry.attributes.position;
        const base = flagBase[i];
        for (let v = 0; v < pos.count; v++) {
          const x = base[v * 3] + 0.11; // 0 біля древка
          pos.array[v * 3 + 2] = Math.sin(x * 22 - t * 2.2) * 0.012 * (x / 0.22);
        }
        pos.needsUpdate = true;
        m.geometry.computeVertexNormals();
      });
    }

    updateLed(now);
    animateLife(now, dt);
    // плавне відкривання / закривання кришки
    const lidTarget = lidOpen ? -1.05 : 0;
    lidPivot.rotation.z += (lidTarget - lidPivot.rotation.z) * Math.min(1, dt * 6);

    paint(now);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function setRunning(on) {
    if (on === running) return;
    running = on;
    if (on) { last = performance.now(); requestAnimationFrame(frame); }
  }
  // малюємо лише коли блок видно на екрані і вкладка активна
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    setRunning(visible && !document.hidden);
  }).observe(viewer);
  document.addEventListener("visibilitychange", () => setRunning(visible && !document.hidden));

  el.addEventListener("webglcontextlost", (e) => { e.preventDefault(); showFallback(); setRunning(false); });

  resize();
  updateCamera();
  renderer.render(scene, camera);
  statusEl.hidden = true;
  zoomEl.hidden = false;
  hintEl.hidden = false;
  setTimeout(() => hintEl.classList.add("is-faded"), 7000);
})();
