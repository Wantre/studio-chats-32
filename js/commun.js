// Commun à toutes les pages : réglages, icônes en pixels, petits bruits des boutons.
(() => {
  const C = window.STUDIO || {};
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // icônes de 9 x 9 cases
  const DESSINS = {
    chat: "#.......#,##.....##,#########,#########,#..###..#,#..###..#,#########,.###.###.,..#####..",
    costume: ".##...##.,####.####,#########,##.###.##,..#####..,..#####..,..#####..,..#####..,..#####..",
    objet: "#########,#.......#,#.#...#.#,#..#.#..#,#...#...#,#..#.#..#,#.#...#.#,#.......#,#########",
    decor: ".......##,...#...##,..###....,.#####...,#######..,####.###.,###...###,#########,#########",
    animation: "#...#....,##..##...,###.###..,########.,#########,########.,###.###..,##..##...,#...#....",
    effet: "....#....,....#....,...###...,..#####..,#########,..#####..,...###...,....#....,....#....",
    tout: "####.####,####.####,####.####,####.####,.........,####.####,####.####,####.####,####.####",
    note: "...######,...######,...#....#,...#....#,...#....#,.###..###,####.####,####.####,.##...##.",
    horloge: "..#####..,.#.....#.,#...#...#,#...#...#,#...###.#,#.......#,#.......#,.#.....#.,..#####..",
    pc: "#########,#.......#,#.##....#,#.......#,#.......#,#########,...###...,..#####..,.........",
    cle: ".........,.###.....,#...#....,#...#####,#...#.#.#,.###..#.#,.........,.........,.........",
    disquette: "########.,##....###,##....###,#########,#########,##.....##,##.....##,##.....##,#########",
    piece: "..#####..,.#.....#.,#...##..#,#..#....#,#.####..#,#..#....#,#...##..#,.#.....#.,..#####..",
    manette: ".........,.##...##.,#########,#.##.#.##,...###...,#.##.#.##,####.####,###...###,.#.....#.",
    livre: "#########,#...#...#,#.#.#.#.#,#...#...#,#.#.#.#.#,#...#...#,#.#.#.#.#,#...#...#,####.####",
    film: "#########,#.#.#.#.#,#########,#.......#,#..##...#,#..###..#,#..##...#,#.......#,#########",
    lire: ".##......,.####....,.######..,.########,.########,.######..,.####....,.##......,.........",
    pause: ".........,.###.###.,.###.###.,.###.###.,.###.###.,.###.###.,.###.###.,.###.###.,.........",
    son: "...#...#.,..##.#..#,####..#.#,####..#.#,####..#.#,####..#.#,..##.#..#,...#...#.,.........",
    muet: "...#.....,..##.....,####.#.#.,####..#..,####..#..,####.#.#.,..##.....,...#.....,.........",
    plein: "###...###,#.......#,#.......#,.........,.........,.........,#.......#,#.......#,###...###",
    menu: ".........,#########,#########,.........,#########,#########,.........,#########,#########",
    loupe: ".####....,#....#...,#....#...,#....#...,#....#...,.#####...,.....##..,......##.,.......##",
    copier: "######...,#....#...,#.######.,#.#....#.,#.#....#.,###....#.,..#....#.,..######.,.........",
    fermer: "##.....##,###...###,.###.###.,..#####..,...###...,..#####..,.###.###.,###...###,##.....##",
    lettre: ".........,#########,##.....##,#.#...#.#,#..#.#..#,#...#...#,#.......#,#########,.........",
    photo: ".#######.,#.....#.#,#..###..#,#.#...#.#,#.#...#.#,#.#...#.#,#..###..#,#.......#,.#######.",
    ecran: ".........,#########,####.####,####..###,####...##,####..###,####.####,#########,.........",
    annonce: ".......##,.....####,#########,#########,#########,.....####,.##....##,.##......,.........",
    crayon: "......##.,.....####,....####.,...####..,..####...,.####....,.###.....,##.......,#........",
    coche: ".........,.......##,......###,##...###.,###.###..,.#####...,..###....,...#.....,.........",
    attention: "....#....,...###...,...#.#...,..##.##..,..##.##..,.#######.,.###.###.,#########,........."
  };
  const icone = (nom) => {
    const rangs = (DESSINS[nom] || DESSINS.objet).split(",");
    let d = "";
    rangs.forEach((r, y) => { for (const m of r.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
    return `<svg viewBox="0 0 9 9" aria-hidden="true"><path d="${d}"/></svg>`;
  };
  const poserIcones = (el = document) => $$("[data-ico]", el).forEach((i) => { i.innerHTML = icone(i.dataset.ico); });
  const changerIcone = (el, nom) => { const i = el.querySelector("[data-ico]"); if (i.dataset.ico !== nom) { i.dataset.ico = nom; i.innerHTML = icone(nom); } };

  // petits bruits, fabriqués sur place
  let ctx, bips = true;
  const audio = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; };
  const bip = (genre = "menu") => {
    if (!bips) return;
    try {
      const a = audio(), t = a.currentTime;
      ({ menu: [[620, 0, .045]], valide: [[520, 0, .07], [780, .07, .12]], non: [[170, 0, .09], [130, .09, .14]], fin: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1046, .3, .28]] }[genre]).forEach(([f, d, l]) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "square"; o.frequency.value = f;
        g.gain.setValueAtTime(.035, t + d); g.gain.exponentialRampToValueAtTime(.0005, t + d + l);
        o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + l + .02);
      });
    } catch { /* pas de son : tant pis */ }
  };
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".btn,.carre,.menu button,[data-bip]");
    if (b) bip(b.matches("[aria-disabled=true],:disabled") ? "non" : b.matches(".jaune") ? "valide" : "menu");
  });

  // réglages de config.js
  const regler = () => {
    if (C.price) $$("[data-prix]").forEach((e) => { e.textContent = C.price; });
    if (C.version) $$("[data-version]").forEach((e) => { e.textContent = C.version; });
    if (C.contact) $$("[data-contact]").forEach((e) => { e.href = C.contact; });
    if (C.mail) $$("[data-mail]").forEach((e) => { e.textContent = C.mail; });
  };
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  window.SC = { C, $$, icone, poserIcones, changerIcone, bip, audio, calme, bips: (v) => (v === undefined ? bips : (bips = v)) };
  poserIcones(); regler();

  const b = document.getElementById("bips");
  if (b) b.addEventListener("click", () => { bips = !bips; b.setAttribute("aria-pressed", bips); changerIcone(b, bips ? "son" : "muet"); if (bips) bip("menu"); });
})();
