// Le fond des menus des vidéos : ciel tramé, sol en damier, volumes à facettes. Dessiné en basse résolution, agrandi sans lissage.
(() => {
  const { calme } = window.SC;
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const CUBE = { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], f: [[3, 2, 1, 0], [6, 7, 4, 5], [7, 3, 0, 4], [2, 6, 5, 1], [0, 1, 5, 4], [7, 6, 2, 3]] };
  const GEMME = { v: [[0, -1.5, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1.5, 0]], f: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]] };
  const ton = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map((s) => Math.round(Math.min(255, ((n >> s) & 255) * k) / 8) * 8)})`; };

  function solide(g, forme, x, y, taille, ry, rx, couleur) {
    const p = forme.v.map(([a, b, c]) => { const X = a * Math.cos(ry) + c * Math.sin(ry), Z = -a * Math.sin(ry) + c * Math.cos(ry), Y = b * Math.cos(rx) - Z * Math.sin(rx), D = b * Math.sin(rx) + Z * Math.cos(rx), k = 6 / (6 - D); return [Math.round(x + X * taille * k), Math.round(y + Y * taille * k), D, X, Y]; });
    forme.f.map((f) => ({ f, d: f.reduce((s, i) => s + p[i][2], 0) / f.length })).sort((a, b) => a.d - b.d).forEach(({ f }) => {
      const [a, b, c] = f.map((i) => p[i]);
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) return;
      const ux = b[3] - a[3], uy = b[4] - a[4], uz = b[2] - a[2], wx = c[3] - a[3], wy = c[4] - a[4], wz = c[2] - a[2];
      const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.abs((n[0] * .35 - n[1] * .75 + n[2] * .6) / (Math.hypot(...n) || 1));
      g.fillStyle = ton(couleur, .45 + .7 * l); g.beginPath(); f.forEach((i, k) => g[k ? "lineTo" : "moveTo"](p[i][0], p[i][1])); g.closePath(); g.fill();
    });
  }

  document.querySelectorAll("canvas[data-decor]").forEach((toile) => {
    const g = toile.getContext("2d"), PAS = 4;
    let l = 0, h = 0, ciel, formes = [], visible = false, minuterie = 0;
    const debut = performance.now();
    const mesurer = () => {
      const r = toile.getBoundingClientRect(), nl = Math.ceil(r.width / PAS), nh = Math.ceil(r.height / PAS);
      if (!nl || !nh || (nl === l && nh === h)) return;
      l = toile.width = nl; h = toile.height = nh;
      ciel = document.createElement("canvas"); ciel.width = l; ciel.height = h;
      const q = ciel.getContext("2d"); q.fillStyle = "#141a3c"; q.fillRect(0, 0, l, h); q.fillStyle = "#26306b";
      for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (BAYER[(y % 8) * 8 + (x % 8)] / 64 < (y / h) * .9) q.fillRect(x, y, 1, 1);
      let s = 7; const hasard = () => (s = (s * 16807) % 2147483647) / 2147483647;
      formes = Array.from({ length: Math.max(6, Math.round(h / 34)) }, (_, i) => ({ f: hasard() < .5 ? CUBE : GEMME, x: (i % 2 ? l - 4 : 4) + (hasard() - .5) * Math.min(60, l * .16), y: (l < 160 ? 62 : 16) + i * 34 + hasard() * 12, r: (7 + hasard() * 9) * (l < 160 ? .7 : 1), c: ["#ffd21f", "#ff7a59", "#5aa9e6", "#7bd389"][Math.floor(hasard() * 4)], v: (.4 + hasard() * .6) * (hasard() < .5 ? 1 : -1) }));
      // « bords » : les volumes restent dans la marge, jamais derrière un texte
      const large = toile.dataset.decor === "bords" && toile.parentElement.querySelector(".large");
      if (large) {
        const marge = (large.getBoundingClientRect().left - r.left + parseFloat(getComputedStyle(large).paddingLeft)) / PAS;
        if (marge < 8) formes = []; // téléphone : la marge est trop fine, il n'en resterait que des miettes
        formes.forEach((q, i) => { const recul = marge - q.r * 1.9 - 1; q.x = i % 2 ? Math.max(q.x, l - recul) : Math.min(q.x, recul); });
      }
      dessiner(0);
    };
    const dessiner = (t) => {
      g.drawImage(ciel, 0, 0);
      const mi = l / 2, hor = h * .7, pro = h * .3, pas = Math.max(60, l / 5);
      for (let i = 0; i < 12; i++) {
        const z0 = i + 1 - ((t * .8) % 2) * .5, z1 = z0 + 1, y0 = hor + pro / Math.max(.4, z1), y1 = hor + pro / Math.max(.4, z0);
        g.fillStyle = i > 5 ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.09)";
        for (let c = -8; c < 8; c++) { if ((c + i) % 2) continue; g.beginPath(); g.moveTo(mi + (c * pas) / z0, y1); g.lineTo(mi + ((c + 1) * pas) / z0, y1); g.lineTo(mi + ((c + 1) * pas) / z1, y0); g.lineTo(mi + (c * pas) / z1, y0); g.fill(); }
      }
      formes.forEach((q) => solide(g, q.f, q.x, q.y + Math.sin(t * 1.4 + q.r) * 3, q.r, t * q.v + q.r, .5, q.c));
    };
    const tour = () => { minuterie = 0; if (!visible || document.hidden || calme.matches) return; dessiner((performance.now() - debut) / 1000); minuterie = setTimeout(() => requestAnimationFrame(tour), 60); };
    const relancer = () => { if (!minuterie) tour(); };
    new ResizeObserver(mesurer).observe(toile);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); }).observe(toile);
    document.addEventListener("visibilitychange", relancer);
    mesurer();
  });
})();
