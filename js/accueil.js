// Page d'accueil : fond vidéo, films, scénarios, plan, catalogue, sons, achat, questions.
(() => {
  const { C, $$, icone, poserIcones, changerIcone, bip, audio, calme } = window.SC;
  const $ = (s) => document.querySelector(s);
  const eco = !!(navigator.connection && navigator.connection.saveData);
  const petit = matchMedia("(max-width: 860px)");
  const el = (balise, attrs = {}, ...enfants) => { const e = document.createElement(balise); for (const [k, v] of Object.entries(attrs)) { if (k in e && k !== "list") e[k] = v; else e.setAttribute(k, v); } e.append(...enfants); return e; };
  const proche = (cible, marge, faire) => { const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { o.disconnect(); faire(); } }, { rootMargin: `${marge}px 0px` }); o.observe(cible); };
  const jouer = (v) => { const p = v.play(); if (p) p.catch(() => {}); };

  /* ---------- fond de l'écran titre ---------- */
  const fond = $("#fond"), fondPause = $("#fond-pause"), affiche = fond.querySelector("img");
  affiche.addEventListener("error", () => affiche.parentElement.remove());
  if (affiche.complete && !affiche.naturalWidth && affiche.currentSrc) affiche.parentElement.remove();
  let fondVideo, fondArret = false, fondVisible = true;
  const lancerFond = () => {
    if (calme.matches || eco || fondVideo) return;
    const nom = matchMedia("(orientation: portrait)").matches ? "fond-tel" : "fond-pc";
    fondVideo = el("video", { muted: true, loop: true, playsInline: true, preload: "auto", tabIndex: -1 });
    fondVideo.setAttribute("muted", "");
    fondVideo.addEventListener("playing", () => { fondVideo.classList.add("pret"); fondPause.hidden = false; }, { once: true });
    fondVideo.addEventListener("error", () => { fondVideo.remove(); fondPause.hidden = true; });
    fondVideo.src = `media/${nom}.mp4`;
    fond.append(fondVideo);
    jouer(fondVideo);
    new IntersectionObserver(([e]) => { fondVisible = e.isIntersecting; if (!fondVisible) fondVideo.pause(); else if (!fondArret) jouer(fondVideo); }).observe(fond);
  };
  if (document.readyState === "complete") lancerFond(); else addEventListener("load", lancerFond);
  fondPause.addEventListener("click", () => {
    fondArret = !fondArret;
    if (fondArret) fondVideo.pause(); else jouer(fondVideo);
    changerIcone(fondPause, fondArret ? "lire" : "pause");
    fondPause.setAttribute("aria-label", fondArret ? "Relancer le fond" : "Mettre le fond en pause");
  });

  /* ---------- menu et iris ---------- */
  const iris = $("#iris"), menu = $("#menu");
  const aller = async (cible) => {
    const rect = () => { const s = document.scrollingElement; s.style.scrollBehavior = "auto"; cible.scrollIntoView(); s.style.scrollBehavior = ""; };
    if (calme.matches || !iris.animate) rect();
    else {
      const grand = `${Math.ceil(Math.hypot(innerWidth, innerHeight)) + 40}px`;
      iris.style.visibility = "visible";
      await iris.animate([{ width: grand, height: grand }, { width: "0px", height: "0px" }], { duration: 260, easing: "steps(9)", fill: "forwards" }).finished;
      rect();
      await new Promise((r) => setTimeout(r, 60));
      const fin = iris.animate([{ width: "0px", height: "0px" }, { width: grand, height: grand }], { duration: 320, easing: "steps(11)", fill: "forwards" });
      await fin.finished;
      iris.style.visibility = "hidden";
    }
    const titre = cible.querySelector("h2");
    if (titre) { titre.tabIndex = -1; titre.focus({ preventScroll: true }); }
  };
  $$('.hud-nav a[href^="#"],.pause a[href^="#"],#start').forEach((a) => a.addEventListener("click", (e) => {
    const cible = $(a.getAttribute("href"));
    if (!cible || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (menu.open) menu.close();
    bip("valide");
    history.replaceState(null, "", a.getAttribute("href"));
    aller(cible);
  }));
  $("#menu-ouvrir").addEventListener("click", () => menu.showModal());
  menu.addEventListener("click", (e) => { if (e.target === menu) menu.close(); });
  const liens = new Map($$('.hud-nav a[href^="#"]').map((a) => [a.getAttribute("href").slice(1), a]));
  const reperer = new IntersectionObserver((v) => v.forEach((x) => { const a = liens.get(x.target.id); if (a) a.toggleAttribute("aria-current", x.isIntersecting); }), { rootMargin: "-45% 0px -50% 0px" });
  liens.forEach((_, id) => reperer.observe(document.getElementById(id)));

  /* ---------- barre d'achat du téléphone ---------- */
  const barre = $("#barre"), vus = { haut: true, achat: false };
  const guet = new IntersectionObserver((v) => { v.forEach((x) => { vus[x.target.id] = x.isIntersecting; }); barre.classList.toggle("la", !vus.haut && !vus.achat); }, { rootMargin: "-80px 0px 0px 0px" });
  guet.observe($("#haut")); guet.observe($("#achat"));

  $$("video[data-affiche]").forEach((v) => proche(v, 900, () => { if (!v.poster) v.poster = v.dataset.affiche; }));

  /* ---------- lecteur ---------- */
  const tele = $("#tele"), ecran = tele.querySelector(".tele-ecran"), film = $("#film"), grosJouer = $("#film-jouer"), temps = $("#film-temps"), duree = $("#film-duree"), bPause = $("#film-pause"), bSon = $("#film-son");
  const minutes = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  let choisi = "claudybot";
  const lireFilm = () => {
    if (!film.src) film.src = `media/videos/${choisi}.mp4`;
    arreterMusique();
    film.muted = false; majSon();
    grosJouer.hidden = true;
    jouer(film);
  };
  const majSon = () => { changerIcone(bSon, film.muted ? "muet" : "son"); bSon.setAttribute("aria-pressed", !film.muted); };
  grosJouer.addEventListener("click", () => { lireFilm(); bPause.focus({ preventScroll: true }); });
  bPause.addEventListener("click", () => (film.paused ? lireFilm() : film.pause()));
  film.addEventListener("click", () => (film.paused ? lireFilm() : film.pause()));
  bSon.addEventListener("click", () => { film.muted = !film.muted; majSon(); });
  film.addEventListener("play", () => { tele.classList.add("marche"); changerIcone(bPause, "pause"); bPause.setAttribute("aria-label", "Pause"); });
  film.addEventListener("pause", () => { tele.classList.remove("marche"); changerIcone(bPause, "lire"); bPause.setAttribute("aria-label", "Lire"); });
  film.addEventListener("ended", () => { grosJouer.hidden = false; });
  film.addEventListener("timeupdate", () => { if (!film.duration) return; const k = film.currentTime / film.duration; temps.value = Math.round(k * 1000); temps.style.setProperty("--v", `${k * 100}%`); temps.setAttribute("aria-valuetext", minutes(film.currentTime)); duree.textContent = minutes(film.currentTime); });
  temps.addEventListener("input", () => { if (film.duration) { film.currentTime = (temps.value / 1000) * film.duration; temps.style.setProperty("--v", `${temps.value / 10}%`); } });
  $("#film-plein").addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else if (film.requestFullscreen) film.requestFullscreen().catch(() => {}); else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen(); });
  const boutonsFilm = $$("#films-liste button");
  boutonsFilm.forEach((b) => b.addEventListener("click", () => {
    choisi = b.dataset.film;
    boutonsFilm.forEach((x) => x.setAttribute("aria-pressed", x === b));
    film.pause(); film.poster = `media/videos/${choisi}.jpg`; film.src = `media/videos/${choisi}.mp4`;
    film.setAttribute("aria-label", b.querySelector("b").textContent);
    temps.value = 0; temps.style.setProperty("--v", "0%"); duree.textContent = "0:00";
    ecran.classList.remove("allume"); void ecran.offsetWidth; ecran.classList.add("allume");
    lireFilm();
    if (petit.matches) tele.scrollIntoView({ block: "center" });
  }));
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && !document.fullscreenElement) film.pause(); }).observe(tele);

  /* ---------- scénarios ---------- */
  const GENRES = [
    ["pub", "Publicité d'un produit", "Un présentateur, un décor, votre objet en vedette. Le public applaudit à la fin.", "salle_arcade"],
    ["info", "Le journal de votre domaine", "Un plateau de télévision et un présentateur pour vos nouvelles de la semaine.", "plateau_tele"],
    ["tuto", "Tutoriel que l'on retient", "Une leçon au tableau, jouée plutôt que récitée. On se souvient du chat, donc du conseil.", "salle_classe"],
    ["sketch", "Sketch de bureau", "Le patron, la stagiaire, la machine à café. Vos collègues se reconnaîtront.", "open_space"],
    ["enquete", "Histoire vraie, façon enquête", "Un suspect, une lampe, un détective. Idéal pour raconter un fait peu connu.", "interrogatoire"],
    ["aventure", "Bande-annonce de jeu ou d'application", "Une exploratrice, un trésor et des effets. De quoi annoncer une sortie.", "grotte_tresor"]
  ];
  const niveaux = $("#niveaux");
  const boutonsNiveau = GENRES.map(([id, nom, texte, decor]) => {
    const b = el("button", { type: "button", className: "niveau" }, el("span", { className: "niveau-texte" }, el("b", { textContent: nom }), el("small", { textContent: texte })));
    b.setAttribute("aria-pressed", "false"); b.setAttribute("data-bip", ""); b.dataset.id = id; b.dataset.decor = decor;
    niveaux.append(b);
    return b;
  });
  const choisirNiveau = (b) => {
    if (b.getAttribute("aria-pressed") === "true" && b.querySelector("video")) return;
    boutonsNiveau.forEach((x) => { const oui = x === b; x.setAttribute("aria-pressed", oui); const v = x.querySelector("video"); if (v && !oui) { v.pause(); v.remove(); } });
    if (calme.matches || eco || b.dataset.absent) return;
    const v = el("video", { muted: true, loop: true, playsInline: true, src: `media/genres/${b.dataset.id}.mp4` });
    v.addEventListener("error", () => v.remove());
    b.insertBefore(v, b.lastChild); jouer(v);
  };
  proche(niveaux, 500, () => {
    boutonsNiveau.forEach((b) => {
      b.style.backgroundImage = `url(media/catalogue/sets/${b.dataset.decor}.webp)`;
      const i = el("img", { alt: "", decoding: "async" });
      i.addEventListener("error", () => { i.remove(); b.dataset.absent = "1"; });
      i.src = `media/genres/${b.dataset.id}.jpg`;
      b.prepend(i);
      b.addEventListener("click", () => { choisirNiveau(b); if (petit.matches) b.scrollIntoView({ behavior: calme.matches ? "auto" : "smooth", inline: "center", block: "nearest" }); });
      b.addEventListener("focus", () => { if (b.matches(":focus-visible")) choisirNiveau(b); });
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !petit.matches) choisirNiveau(b); });
    });
    boutonsNiveau[0].setAttribute("aria-pressed", "true");
  });
  new IntersectionObserver(([e]) => {
    const actif = boutonsNiveau.find((b) => b.getAttribute("aria-pressed") === "true");
    if (!actif) return;
    const v = actif.querySelector("video");
    if (e.isIntersecting) { if (v) jouer(v); else choisirNiveau(actif); } else if (v) v.pause();
  }, { threshold: .25 }).observe(niveaux);
  let defile;
  niveaux.addEventListener("scroll", () => { clearTimeout(defile); defile = setTimeout(() => { if (!petit.matches) return; const m = innerWidth / 2; choisirNiveau(boutonsNiveau.reduce((a, b) => { const d = (x) => { const r = x.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - m); }; return d(b) < d(a) ? b : a; })); }, 120); }, { passive: true });

  /* ---------- d'une phrase au film ---------- */
  const DITS = { texte: "La phrase dite par la voix. Les sous-titres la suivent mot à mot.", decor: "Un décor de la bibliothèque, et l'heure qu'il y fait. La lumière suit.", chat: "Filature, en tenue de détective. Il réfléchit, puis sort sa loupe au quart de la phrase.", camera: "La caméra part du cahier ouvert et s'en approche doucement.", son: "Un souffle numérique, au moment où l'image change." };
  const montrerPlan = (l) => { $$(".plan-choix button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.l === l)); $$(".plan pre span").forEach((s) => s.classList.toggle("vu", s.dataset.l === l)); $("#plan-dit").textContent = DITS[l]; };
  $$(".plan-choix button").forEach((b) => { b.setAttribute("data-bip", ""); b.addEventListener("click", () => montrerPlan(b.dataset.l)); });
  montrerPlan("texte");
  const phrase = $("#phrase");
  if (!calme.matches) {
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const t = phrase.dataset.texte; let n = 0;
      phrase.style.minHeight = `${phrase.offsetHeight}px`; phrase.setAttribute("aria-label", t); phrase.classList.add("tape"); phrase.textContent = "";
      const m = setInterval(() => { n += 1; phrase.textContent = t.slice(0, n); if (n >= t.length) clearInterval(m); }, 34);
    }, { threshold: .6 });
    o.observe(phrase);
  }
  const rendu = $("#rendu"), bRendu = $("#rendu-pause");
  let renduArret = calme.matches || eco;
  const lireRendu = () => { if (!rendu.src) rendu.src = "img/exemple.mp4"; jouer(rendu); };
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) rendu.pause(); else if (!renduArret) lireRendu(); }, { threshold: .3 }).observe(rendu);
  bRendu.addEventListener("click", () => { renduArret = !rendu.paused; if (renduArret) rendu.pause(); else lireRendu(); });
  rendu.addEventListener("play", () => { changerIcone(bRendu, "pause"); bRendu.setAttribute("aria-label", "Mettre l'extrait en pause"); });
  rendu.addEventListener("pause", () => { changerIcone(bRendu, "lire"); bRendu.setAttribute("aria-label", "Lire l'extrait"); });

  /* ---------- données de la bibliothèque ---------- */
  let donnees;
  const charger = () => donnees || (donnees = fetch("media/catalogue.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { donnees = null; throw e; }));
  // les descriptions peuvent arriver coupées : on s'arrête à la dernière phrase entière
  const insecable = (t) => t.replace(/« /g, "«\u00a0").replace(/ ([»:;?!])/g, "\u00a0$1");
  const propre = (t = "") => {
    t = insecable(t.trim());
    if (t.length < 135 || /[.!?»]$/.test(t)) return t;
    const fin = Math.max(t.lastIndexOf(". "), t.lastIndexOf("! "), t.lastIndexOf("? "));
    if (fin > 40) return t.slice(0, fin + 1);
    return `${t.slice(0, t.lastIndexOf(" ")).replace(/[\s,;:]+$/, "")}…`;
  };
  const compter = (d) => {
    d.genres.forEach((g) => $$(`[data-n="${g.id}"]`).forEach((e) => { e.textContent = g.items.length; }));
    $("#cat-total").textContent = `Les ${d.total} éléments sont là`;
    $("#boite-total").textContent = `${d.genres.map((g) => `${g.items.length} ${g.name.toLowerCase()}`).join(", ").replace(/, ([^,]*)$/, " et $1")}`;
    $("#boite-sons").textContent = `${d.effects.length} bruitages et ${d.musics.length} musiques`;
  };
  const tranquille = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  const compterTot = () => tranquille(() => charger().then(compter).catch(() => $$("#inventaire b").forEach((b) => b.remove())));
  if (document.readyState === "complete") compterTot(); else addEventListener("load", compterTot);

  /* ---------- catalogue ---------- */
  const ICONES = { tout: "tout", characters: "chat", outfits: "costume", props: "objet", sets: "decor", animations: "animation", effects: "effet" };
  const PHRASES = {
    outfits: "Un costume à mettre sur un chat de la troupe.", props: "Un objet à poser dans un décor, à côté d'un chat ou sur un meuble.",
    sets: "Un décor complet, avec ses lumières et ses repères pour placer les chats.", animations: "Un mouvement que tous les chats savent jouer.", effects: "Un effet à ajouter par-dessus l'action."
  };
  const SINGULIER = { characters: "Personnage", outfits: "Costume", props: "Objet", sets: "Décor", animations: "Animation", effects: "Effet" };
  const simple = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").toLowerCase();

  const monterCatalogue = (d) => {
    const onglets = $("#cat-onglets"), grille = $("#cat-grille"), corps = $("#cat-corps"), champ = $("#cat-cherche"), vide = $("#cat-vide"), fiche = $("#cat-fiche"), page = $("#cat-page"), avant = $("#cat-avant"), apres = $("#cat-apres"), boite = $("#fiche-tel"), boiteCorps = $("#fiche-tel-corps");
    const tous = d.genres.flatMap((g) => g.items.map((i) => ({ ...i, genre: g.id, cle: simple(`${i.name} ${i.id.replace(/_/g, " ")} ${i.about || ""} ${SINGULIER[g.id] || g.name}`) })));
    let rayon = d.genres[0].id, liste = [], p = 0, pos = 0;
    const parPage = () => (petit.matches ? 12 : innerWidth <= 1100 ? 16 : 24);
    const image = (i, taille) => {
      const img = el("img", { alt: "", decoding: "async", width: taille, height: taille });
      img.addEventListener("error", () => img.remove());
      img.src = `media/catalogue/${i.genre}/${i.id}.webp`;
      return img;
    };
    const film3 = (i) => { const v = el("video", { muted: true, loop: true, playsInline: true, src: `media/catalogue/animations/${i.id}.mp4` }); v.addEventListener("error", () => v.remove()); jouer(v); return v; };

    const remplir = (cadre, i) => {
      const vue = el("div", { className: `vue${i.genre === "sets" ? " portrait" : ""}` }, image(i, 360));
      if (i.anim && !calme.matches) vue.append(film3(i));
      const code = el("p", { className: "code" }, "Nom dans un plan : ", el("b", { textContent: i.id }));
      cadre.replaceChildren(vue, el("h3", { textContent: i.name }), el("p", { textContent: propre(i.about) || PHRASES[i.genre] || "" }), code);
    };
    const choisir = (n, { focus = false, ouvrir = false } = {}) => {
      pos = Math.max(0, Math.min(liste.length - 1, n));
      const pp = parPage(), np = Math.floor(pos / pp);
      if (np !== p) { p = np; dessiner(); }
      const boutons = [...grille.children];
      boutons.forEach((b, k) => { const oui = p * pp + k === pos; b.setAttribute("aria-selected", oui); b.tabIndex = oui ? 0 : -1; if (oui && focus) b.focus({ preventScroll: ouvrir }); });
      const i = liste[pos];
      if (!i) return;
      if (petit.matches) { if (ouvrir) { remplir(boiteCorps, i); if (!boite.open) boite.showModal(); } } else remplir(fiche, i);
    };
    const dessiner = () => {
      const pp = parPage(), pages = Math.max(1, Math.ceil(liste.length / pp));
      p = Math.min(p, pages - 1);
      grille.replaceChildren(...liste.slice(p * pp, p * pp + pp).map((i, k) => {
        const cadre = el("span", { className: "img" }, image(i, 160));
        if (i.anim) { const m = el("i", { className: "bouge" }); m.innerHTML = icone("lire"); m.title = "Animation visible"; cadre.append(m); }
        const b = el("button", { type: "button", className: "piece" }, cadre, el("span", { className: "nom", textContent: i.name }));
        b.setAttribute("role", "option"); b.tabIndex = -1; b.setAttribute("data-bip", "");
        b.addEventListener("click", () => choisir(p * pp + k, { ouvrir: true, focus: true }));
        if (i.anim) {
          b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !calme.matches && !cadre.querySelector("video")) cadre.insertBefore(film3(i), cadre.lastChild); });
          b.addEventListener("pointerleave", () => { const v = cadre.querySelector("video"); if (v) v.remove(); });
        }
        return b;
      }));
      page.textContent = liste.length ? `Page ${p + 1} sur ${pages}` : "";
      avant.disabled = p === 0; apres.disabled = p >= pages - 1;
    };
    const filtrer = () => {
      const mots = simple(champ.value.trim()).split(/\s+/).filter(Boolean);
      const trouves = mots.length ? tous.filter((i) => mots.every((m) => i.cle.includes(m))) : tous;
      $$("button", onglets).forEach((b) => {
        const n = b.dataset.r === "tout" ? trouves.length : trouves.filter((i) => i.genre === b.dataset.r).length;
        b.querySelector("small").textContent = n;
        const oui = b.dataset.r === rayon; b.setAttribute("aria-selected", oui); b.tabIndex = oui ? 0 : -1;
      });
      liste = rayon === "tout" ? trouves : trouves.filter((i) => i.genre === rayon);
      p = 0; dessiner(); choisir(0);
      vide.hidden = !!liste.length; grille.hidden = !liste.length;
      if (!liste.length) {
        fiche.replaceChildren();
        const ailleurs = trouves.length;
        vide.textContent = ailleurs ? `Rien dans ce rayon, mais ${ailleurs} résultat${ailleurs > 1 ? "s" : ""} dans « Tout ».` : `Rien ne correspond à « ${champ.value.trim()} ». Essayez un mot plus court.`;
      }
    };
    const changer = (r, focus) => { rayon = r; filtrer(); const b = onglets.querySelector(`[data-r="${r}"]`); if (focus) b.focus({ preventScroll: true }); onglets.scrollTo({ left: b.offsetLeft - 40, behavior: "auto" }); };
    [...d.genres, { id: "tout", name: "Tout" }].forEach((g) => {
      const i = el("i", { className: "ico" }); i.innerHTML = icone(ICONES[g.id] || "objet");
      const b = el("button", { type: "button" }, i, g.name, el("small"));
      b.dataset.r = g.id; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "cat-corps"); b.setAttribute("data-bip", "");
      b.addEventListener("click", () => changer(g.id));
      onglets.append(b);
    });
    const fleche = (e, n, i) => ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key]);
    onglets.addEventListener("keydown", (e) => { const b = $$("button", onglets), i = fleche(e, b.length, b.indexOf(document.activeElement)); if (i === undefined) return; e.preventDefault(); changer(b[(i + b.length) % b.length].dataset.r, true); });
    grille.addEventListener("keydown", (e) => {
      const col = getComputedStyle(grille).gridTemplateColumns.split(" ").length, pp = parPage();
      const n = { ArrowRight: pos + 1, ArrowLeft: pos - 1, ArrowDown: pos + col, ArrowUp: pos - col, Home: 0, End: liste.length - 1, PageDown: pos + pp, PageUp: pos - pp }[e.key];
      if (n === undefined) return;
      e.preventDefault(); bip("menu"); choisir(n, { focus: true });
    });
    const tourner = (s) => { const pp = parPage(); choisir((p + s) * pp); };
    avant.addEventListener("click", () => tourner(-1)); apres.addEventListener("click", () => tourner(1));
    let attente;
    champ.addEventListener("input", () => { clearTimeout(attente); attente = setTimeout(() => { if (champ.value.trim() && rayon !== "tout") rayon = "tout"; filtrer(); }, 120); });
    boite.addEventListener("click", (e) => {
      if (e.target === boite || e.target.closest("[data-fermer]")) { boite.close(); return; }
      const b = e.target.closest("[data-pas]");
      if (b) choisir((pos + Number(b.dataset.pas) + liste.length) % liste.length, { ouvrir: true });
    });
    boite.addEventListener("close", () => { boiteCorps.replaceChildren(); const b = grille.querySelector("[aria-selected=true]"); if (b) b.focus(); });
    let largeur = parPage();
    addEventListener("resize", () => { if (parPage() !== largeur) { largeur = parPage(); p = Math.floor(pos / largeur); dessiner(); choisir(pos); } });
    corps.setAttribute("aria-busy", "false");
    filtrer();
  };
  proche($("#cat"), 500, () => charger().then(monterCatalogue).catch(() => { const v = $("#cat-vide"); v.hidden = false; v.textContent = "Le catalogue n'a pas pu se charger. Vérifiez votre connexion, puis rechargez la page."; }));

  /* ---------- la troupe en 3D ---------- */
  proche($("#troupe"), 500, () => charger().then((d) => {
    const portraits = $("#portraits"), attente = $("#scene-attente"), etat = $("#scene-etat"), stats = $("#perso-stats"), bPixel = $("#scene-pixel");
    let theatre, demande = 0;
    const nombre = (n) => n.toLocaleString("fr-FR");
    const montrer = async (m, b) => {
      const ma = ++demande;
      $$("button", portraits).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("#perso-nom").textContent = m.name; $("#perso-dit").textContent = propre(m.about);
      stats.replaceChildren(); attente.hidden = false; etat.textContent = "Chargement du modèle";
      try {
        if (!theatre) theatre = import("./troupe.js").then((t) => t.monter($("#scene-3d"), $("#scene"), calme.matches));
        const t = await theatre;
        const info = await t.charger(`media/modeles/${m.id}.glb`, (k) => { if (ma === demande) etat.textContent = `Chargement ${Math.round(k * 100)} %`; });
        if (ma !== demande) return;
        t.montrer(info); attente.hidden = true;
        $("#scene-3d").setAttribute("aria-label", `${m.name} en 3D. Flèches gauche et droite pour tourner.`);
        [["Triangles", nombre(info.triangles)], ["Matières", nombre(info.matieres)], ["Fichier", `${(info.octets / 1e6).toFixed(1).replace(".", ",")} Mo`]].forEach(([k, v]) => stats.append(el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v }))));
      } catch (e) {
        if (ma !== demande) return;
        theatre = null;
        etat.textContent = "La 3D n'est pas disponible ici";
        console.warn("Modèle 3D :", e.message);
      }
    };
    d.modeles.forEach((m) => {
      const b = el("button", { type: "button" }, el("img", { alt: "", src: `media/catalogue/characters/${m.id}.webp`, width: 100, height: 100 }), el("span", { textContent: m.name }));
      b.setAttribute("aria-pressed", "false"); b.setAttribute("data-bip", "");
      b.addEventListener("click", () => montrer(m, b));
      portraits.append(b);
    });
    bPixel.addEventListener("click", async () => { const oui = bPixel.getAttribute("aria-pressed") !== "true"; bPixel.setAttribute("aria-pressed", oui); if (theatre) (await theatre).gros(oui); });
    if (eco) { etat.textContent = "Choisissez un portrait"; $("#perso-nom").textContent = d.modeles[0].name; $("#perso-dit").textContent = propre(d.modeles[0].about); }
    else montrer(d.modeles[0], portraits.firstElementChild);
  }).catch(() => { $("#scene-etat").textContent = "La 3D n'est pas disponible ici"; }));

  /* ---------- table de mixage ---------- */
  let arreterMusique = () => {};
  proche($("#sons"), 300, () => charger().then((d) => {
    const pads = $("#pads"), pistes = $("#pistes"), dit = $("#table-dit"), volM = $("#vol-musique"), volB = $("#vol-bruits"), vu = $("#vu"), g = vu.getContext("2d");
    let noeuds, musique, pisteActive, boucle = 0;
    const table = () => {
      if (noeuds) return noeuds;
      const a = audio(), analyse = a.createAnalyser(), gm = a.createGain(), gb = a.createGain();
      analyse.fftSize = 128; analyse.smoothingTimeConstant = .7;
      gm.connect(analyse); gb.connect(analyse); analyse.connect(a.destination);
      noeuds = { a, analyse, gm, gb, niveaux: new Uint8Array(analyse.frequencyBinCount) };
      regler();
      return noeuds;
    };
    const regler = () => { [volM, volB].forEach((v) => v.style.setProperty("--v", `${v.value}%`)); if (noeuds) { noeuds.gm.gain.value = (volM.value / 100) ** 2; noeuds.gb.gain.value = (volB.value / 100) ** 2; } };
    volM.addEventListener("input", regler); volB.addEventListener("input", regler); regler();
    const fondVu = () => { g.fillStyle = "#05081e"; g.fillRect(0, 0, 192, 36); g.fillStyle = "#1c2554"; for (let x = 0; x < 32; x++) for (let y = 0; y < 8; y++) g.fillRect(x * 6 + 1, y * 4 + 3, 4, 2); };
    const dessinerVu = () => {
      boucle = 0; fondVu();
      noeuds.analyse.getByteFrequencyData(noeuds.niveaux);
      let total = 0;
      for (let x = 0; x < 32; x++) { const n = Math.round((noeuds.niveaux[Math.floor(x * 1.5)] / 255) * 8); total += n; for (let y = 0; y < n; y++) { g.fillStyle = y > 6 ? "#ff7a59" : y > 4 ? "#ffd21f" : "#7bd389"; g.fillRect(x * 6 + 1, (7 - y) * 4 + 3, 4, 2); } }
      if (total || (musique && !musique.paused)) boucle = requestAnimationFrame(dessinerVu);
    };
    const animer = () => { if (!boucle) boucle = requestAnimationFrame(dessinerVu); };
    fondVu();
    const ouvrir = async (id) => { const r = await fetch(`media/sons/${id}.mp3`); if (!r.ok) throw new Error(id); return table().a.decodeAudioData(await r.arrayBuffer()); };
    const memoire = new Map();
    const echantillon = (id) => { if (!memoire.has(id)) memoire.set(id, ouvrir(id).catch((e) => { memoire.delete(id); throw e; })); return memoire.get(id); };
    d.effects.forEach((s) => {
      const b = el("button", { type: "button", className: "pad", textContent: s.name, title: s.about });
      b.addEventListener("click", async () => {
        const n = table(); dit.textContent = `${s.name} : ${s.about}`;
        try {
          const son = await echantillon(s.id), src = n.a.createBufferSource();
          src.buffer = son; src.connect(n.gb); src.start(); b.classList.add("joue"); sources.add(src);
          src.onended = () => { sources.delete(src); b.classList.remove("joue"); };
          setTimeout(() => b.classList.remove("joue"), Math.min(400, son.duration * 1000)); animer();
        } catch { dit.textContent = "Ce son n'a pas pu se charger"; }
      });
      pads.append(b);
    });
    const sources = new Set();
    arreterMusique = () => {
      if (musique) musique.pause();
      if (pisteActive) { pisteActive.setAttribute("aria-pressed", "false"); changerIcone(pisteActive, "lire"); pisteActive = null; }
    };
    d.musics.forEach((s) => {
      const i = el("i", { className: "ico" }); i.dataset.ico = "lire"; i.innerHTML = icone("lire");
      const b = el("button", { type: "button", className: "piste", title: s.about }, i, s.name);
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (pisteActive === b) { arreterMusique(); dit.textContent = "En pause"; return; }
        arreterMusique(); film.pause();
        const n = table();
        if (!musique) { musique = new Audio(); musique.loop = true; n.a.createMediaElementSource(musique).connect(n.gm); musique.addEventListener("error", () => { arreterMusique(); dit.textContent = "Cette musique n'a pas pu se charger"; }); }
        musique.src = `media/sons/${s.id}.mp3`; jouer(musique);
        pisteActive = b; b.setAttribute("aria-pressed", "true"); changerIcone(b, "pause");
        dit.textContent = s.name; animer();
      });
      pistes.append(b);
    });
    $("#sons-stop").addEventListener("click", () => { arreterMusique(); sources.forEach((s) => s.stop()); dit.textContent = "Prête"; });
  }).catch(() => { $("#table-dit").textContent = "Les sons n'ont pas pu se charger"; }));

  /* ---------- achat ---------- */
  const jaquette = $(".devant img");
  jaquette.addEventListener("error", () => jaquette.remove());
  const payer = $("#payer"), accord = $("#accord"), erreur = $("#accord-erreur");
  if (C.pay) {
    payer.href = C.pay; payer.removeAttribute("aria-disabled"); payer.removeAttribute("role"); payer.textContent = `Payer ${C.price}`;
    $("#accord-bloc").hidden = false;
    payer.addEventListener("click", (e) => { if (accord.checked) return; e.preventDefault(); erreur.textContent = "Cochez la case ci-dessus pour recevoir le pack tout de suite."; accord.focus(); bip("non"); });
    accord.addEventListener("change", () => { if (accord.checked) erreur.textContent = ""; });
  } else {
    payer.tabIndex = 0;
    $$("[data-achat]").forEach((a) => { a.textContent = "Bientôt disponible"; });
  }

  /* ---------- carte mémoire ---------- */
  const blocs = $$("#carte h3 button");
  blocs.forEach((b) => {
    b.setAttribute("data-bip", "");
    b.addEventListener("click", () => {
      const ouvert = b.getAttribute("aria-expanded") === "true";
      if (ouvert && !petit.matches) return;
      const haut = b.getBoundingClientRect().top;
      blocs.forEach((x) => { const oui = x === b && !ouvert; x.setAttribute("aria-expanded", oui); document.getElementById(x.getAttribute("aria-controls")).hidden = !oui; });
      if (petit.matches) scrollBy({ top: b.getBoundingClientRect().top - haut, behavior: "instant" });
    });
    b.addEventListener("keydown", (e) => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!n) return; e.preventDefault(); blocs[(blocs.indexOf(b) + n + blocs.length) % blocs.length].focus(); });
  });
  poserIcones();
})();
