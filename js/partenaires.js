// La page des marques : exemples, prix et audience venus du service, demande en quatre étapes, attente de la proposition.
(() => {
  const { C, $$, icone, changerIcone, bip, calme, S } = window.SC;
  const { el, typo, appeler, euros, nombre, jourLong, commande, panne, dire, viser, MAILS } = S;
  const $ = (id) => document.getElementById(id);
  const eco = !!(navigator.connection && navigator.connection.saveData);
  const petit = matchMedia("(max-width: 860px)");
  const jouer = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  const defiler = (cible, block = "start") => cible.scrollIntoView({ block, behavior: calme.matches ? "auto" : "smooth" });

  /* ---------- l'extrait du haut ---------- */
  const hero = $("hero"), bHero = $("hero-pause");
  let heroArret = calme.matches || eco;
  const lireHero = () => { if (!hero.src) hero.src = "media/genres/pub.mp4"; jouer(hero); };
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) hero.pause(); else if (!heroArret) lireHero(); }, { threshold: .2 }).observe(hero);
  bHero.addEventListener("click", () => { heroArret = !hero.paused; if (heroArret) hero.pause(); else lireHero(); });
  hero.addEventListener("play", () => { changerIcone(bHero, "pause"); bHero.setAttribute("aria-label", "Mettre l'extrait en pause"); });
  hero.addEventListener("pause", () => { changerIcone(bHero, "lire"); bHero.setAttribute("aria-label", "Lire l'extrait"); });

  /* ---------- les trois films ---------- */
  const film = $("film"), gros = $("film-jouer"), tele = $("tele"), boutons = $$("#films-liste button");
  let choisi = "claudybot";
  const lire = () => { if (!film.src) film.src = `media/videos/${choisi}.mp4`; film.controls = true; gros.hidden = true; jouer(film); };
  gros.addEventListener("click", () => { lire(); film.focus({ preventScroll: true }); });
  film.addEventListener("play", () => tele.classList.add("marche"));
  film.addEventListener("pause", () => tele.classList.remove("marche"));
  film.addEventListener("ended", () => { if (document.fullscreenElement) document.exitFullscreen(); film.controls = false; gros.hidden = false; });
  boutons.forEach((b) => b.addEventListener("click", () => {
    choisi = b.dataset.film;
    boutons.forEach((x) => x.setAttribute("aria-pressed", x === b));
    film.pause(); film.poster = `media/videos/${choisi}.jpg`; film.src = `media/videos/${choisi}.mp4`;
    film.setAttribute("aria-label", b.querySelector("b").textContent);
    lire();
    if (petit.matches) defiler(tele, "center");
  }));
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && !document.fullscreenElement) film.pause(); }).observe(tele);

  /* ---------- les genres ---------- */
  const niveaux = $("niveaux");
  const genres = [
    ["pub", "Le présentateur", "Votre produit en vedette, un décor, un public qui applaudit."],
    ["info", "Le journal télévisé", "Votre nouveauté annoncée comme un grand titre."],
    ["tuto", "La leçon", "Un mode d'emploi joué au tableau plutôt que récité."],
    ["sketch", "La vie de bureau", "Un petit problème du quotidien, que votre produit règle."],
    ["enquete", "L'enquête", "Un détective suit les indices et tombe sur votre produit."],
    ["aventure", "La bande-annonce", "Une exploratrice, un trésor et des effets pour une sortie."]
  ].map(([id, nom, texte], n) => {
    const b = el("button", { type: "button", class: "niveau", "aria-pressed": String(!n), "data-bip": "" }, el("img", { src: `media/genres/${id}.jpg`, alt: "", loading: "lazy", width: 480, height: 854 }), el("span", { class: "niveau-texte" }, el("b", { texte: nom }), el("small", { texte })));
    b.dataset.id = id;
    b.addEventListener("click", () => { choisirGenre(b); if (petit.matches) b.scrollIntoView({ behavior: calme.matches ? "auto" : "smooth", inline: "center", block: "nearest" }); });
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) choisirGenre(b); });
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !petit.matches) choisirGenre(b); });
    niveaux.append(b);
    return b;
  });
  const choisirGenre = (b) => {
    if (b.getAttribute("aria-pressed") === "true" && b.querySelector("video")) return;
    genres.forEach((x) => { const oui = x === b; x.setAttribute("aria-pressed", oui); const v = x.querySelector("video"); if (v && !oui) { v.pause(); v.remove(); } });
    if (calme.matches || eco) return;
    const v = el("video", { muted: true, loop: true, playsInline: true, src: `media/genres/${b.dataset.id}.mp4` });
    v.addEventListener("error", () => v.remove());
    b.insertBefore(v, b.lastChild); jouer(v);
  };
  new IntersectionObserver(([e]) => { const actif = genres.find((b) => b.getAttribute("aria-pressed") === "true"), v = actif.querySelector("video"); if (!e.isIntersecting) { if (v) v.pause(); } else if (v) jouer(v); else choisirGenre(actif); }, { threshold: .25 }).observe(niveaux);
  let defile;
  niveaux.addEventListener("scroll", () => { clearTimeout(defile); defile = setTimeout(() => { if (!petit.matches) return; const loin = (x) => { const r = x.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2); }; choisirGenre(genres.reduce((a, b) => (loin(b) < loin(a) ? b : a))); }, 120); }, { passive: true });

  /* ---------- prix et audience ---------- */
  const form = $("form"), radios = $("choix-format"), cartes = $("cartouches");
  const noms = new Map($$("[data-format]", cartes).map((c) => [c.dataset.format, c.querySelector("h3").textContent]));
  const poserFormats = (liste) => {
    const vus = new Set(liste.map((f) => f.id));
    $$("[data-format]").forEach((e) => { const la = vus.has(e.dataset.format); e.hidden = !la; const r = e.querySelector("input"); if (r && !la) r.checked = false; });
    liste.forEach((f) => {
      noms.set(f.id, f.name);
      [cartes, radios].forEach((boite) => {
        let e = $$("[data-format]", boite).find((x) => x.dataset.format === f.id);
        if (!e) { e = boite.lastElementChild.cloneNode(true); e.dataset.format = f.id; e.hidden = false; const r = e.querySelector("input"); if (r) { r.value = f.id; r.checked = false; } const l = e.querySelector("[data-choisir]"); if (l) l.dataset.choisir = f.id; boite.append(e); }
        e.querySelector("h3,b").textContent = typo(f.name);
        if (f.about) e.querySelector("[data-about]").textContent = typo(f.about);
        const prix = Number.isFinite(f.from_cents) ? euros(f.from_cents) : "";
        if (boite === cartes) { const p = e.querySelector(".c-prix"); p.lastElementChild.textContent = prix; p.firstElementChild.textContent = prix ? "à partir de" : "Prix dans la proposition"; }
        else e.querySelector("em").replaceChildren(...(prix ? ["à partir de", el("strong", { texte: prix })] : []));
      });
    });
  };
  const poserAudience = (a) => {
    const mettre = (id, n, sinon) => { const e = $(id), vrai = Number.isFinite(n); e.classList.toggle("mots", !vrai); e.textContent = vrai ? nombre(n) : sinon; };
    mettre("s-abonnes", a.followers, "pas encore relevé"); mettre("s-films", a.videos, "pas encore relevé"); mettre("s-vues", a.median_views, "pas encore mesuré");
    $("score-dit").textContent = a.followers < 1000 ? "Le compte démarre. Vous payez surtout un film original, écrit et tourné pour vous." : "Ce sont les vrais chiffres du compte. Ils ne sont pas une promesse pour votre film.";
    $("score-date").textContent = typo([a.updated ? `Relevé le ${jourLong(a.updated)}.` : "", "Valeur médiane : la moitié des films font plus, l'autre moitié fait moins."].join(" ").trim());
  };
  const sansTarifs = () => {
    $$(".c-prix", cartes).forEach((p) => { p.firstElementChild.textContent = "Prix dans la proposition"; });
    const n = $("formats-panne"); n.hidden = false;
    n.textContent = typo("Les prix de départ ne s'affichent pas pour l'instant : notre service ne répond pas. Vous pouvez préparer votre demande, elle reste gardée dans ce navigateur.");
    $$("#score dd").forEach((d) => { d.textContent = "indisponible"; });
    $("score-dit").textContent = "Les chiffres ne sont pas arrivés. Vous pouvez les voir directement sur les profils TikTok et Instagram de Wantre.";
  };
  let fermee = false;
  const fermer = () => {
    fermee = true;
    form.replaceWith(panne("Wantre n'accepte pas de nouvelle demande pour le moment. Écrivez-nous si vous voulez être prévenu de la réouverture.", "Les demandes sont fermées"));
    $("brouillon").hidden = true;
  };
  appeler("/tarifs").then((t) => {
    if (Array.isArray(t.formats) && t.formats.length) poserFormats(t.formats); else sansTarifs();
    if (t.audience) poserAudience(t.audience);
    majFiche();
    if (t.open === false) fermer();
  }).catch(sansTarifs);

  /* ---------- la demande, étape par étape ---------- */
  const CLE = "chats32-brouillon-marque";
  const pas = $$("[data-pas]", form), onglets = $$("[data-aller]", form), avant = $("avant"), apres = $("apres"), dit = $("demande-dit");
  const PAR_PAS = [["brand", "url", "contact", "email", "company"], ["product", "goal", "audience", "must_say", "must_avoid", "proofs"], ["format", "networks", "when", "budget", "reuse"], ["accept"]];
  const GUIDES = [
    ["camomille", "Camomille", "Bonjour ! Commençons par faire connaissance."],
    ["puce", "Puce", "Je note chaque mot. Dites-le comme à un ami, trois phrases simples suffisent."],
    ["florin", "Florin", "Un clin d'œil se remarque, un film dédié explique, une série installe. Moi, je compte."],
    ["codicille", "Maître Codicille", "J'ai lu toutes les conditions. Faites comme moi avant de cocher la case."]
  ];
  const CONSEILS = {
    brand: "Écrivez-le comme sur votre logo. C'est le nom que les chats prononceront.",
    url: "La page aide à comprendre ce que vous vendez. Un profil TikTok ou Instagram convient aussi.",
    contact: "C'est à cette personne que nous répondrons.",
    email: "Vérifiez bien l'adresse. L'idée, le prix et le film à valider arrivent là.",
    company: "Utile si la marque et l'entreprise n'ont pas le même nom.",
    product: "Dites ce que c'est, à quoi ça sert, et ce que les autres n'ont pas.",
    goal: "Un seul but par film. On retient mieux une idée que quatre.",
    audience: "Plus c'est précis, plus le film sonne juste. « Tout le monde » ne m'aide pas beaucoup.",
    must_say: "Gardez le plus important. Un film court retient une phrase, rarement cinq.",
    must_avoid: "Dites-le maintenant plutôt qu'après le tournage.",
    proofs: "Je note tout, mais je n'invente jamais une preuve. Un lien suffit.",
    format: "Les prix affichés sont des prix de départ. Le vôtre sera dans la proposition.",
    networks: "Le même film part sur chaque réseau choisi.",
    when: "Comptez le tournage, puis le temps de votre accord. Une date trop proche peut être impossible.",
    budget: "Un montant honnête fait gagner du temps à tout le monde. Je l'ai calculé.",
    reuse: "Sans cette option, vous pouvez partager le lien du film, mais pas le publier vous-même.",
    accept: "La case vaut accord. Les deux liens s'ouvrent à part, votre fiche reste ici."
  };
  const dans = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const valeur = (n) => { const c = form.elements[n]; return c && typeof c.value === "string" ? c.value.trim() : ""; };
  const reseaux = () => $$('[name="networks"]:checked', form).map((c) => c.value);
  const lien = () => { const v = valeur("url"); return !v || /^https?:\/\//i.test(v) ? v : `https://${v.replace(/^\/+/, "")}`; };
  const lienValable = (v) => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) && /^[^\s.]+(\.[^\s.]+)+$/.test(u.hostname) && !/\s/.test(v); } catch { return false; } };
  // chaque règle rend une phrase, ou rien si tout va bien
  const REGLES = {
    brand: () => (valeur("brand").length < 2 ? "Écrivez le nom de votre marque." : ""),
    url: () => (!valeur("url") ? "Indiquez un site, une boutique ou un profil." : lienValable(lien()) ? "" : "Cette adresse semble incomplète. Exemple : monsite.fr"),
    contact: () => (valeur("contact").length < 2 ? "Écrivez votre prénom et votre nom." : ""),
    email: () => (!valeur("email") ? "Écrivez votre adresse e-mail." : MAILS.test(valeur("email")) ? "" : "Cette adresse e-mail semble incomplète. Exemple : prenom@marque.fr"),
    product: () => (valeur("product").length < 20 ? "Décrivez votre produit en une phrase au moins." : ""),
    goal: () => (valeur("goal").length < 5 ? "Choisissez un but, ou écrivez le vôtre." : ""),
    audience: () => (valeur("audience").length < 3 ? "Dites à qui le film s'adresse." : ""),
    format: () => (form.querySelector('[name="format"]:checked') ? "" : "Choisissez un format."),
    networks: () => (reseaux().length ? "" : "Choisissez au moins un réseau."),
    when: () => (form.elements.when.validity.badInput ? "Cette date est incomplète." : !valeur("when") ? "" : valeur("when") < dans(1) ? "Choisissez une date à partir de demain." : valeur("when") > dans(179) ? "Choisissez une date dans les six prochains mois." : ""),
    accept: () => (form.elements.accept.checked ? "" : "Cochez la case pour envoyer la demande.")
  };
  const verifier = (n) => { const texte = REGLES[n] ? REGLES[n]() : ""; dire(form, n, texte); return !texte; };
  const premiereErreur = (k) => PAR_PAS[k].filter((n) => !verifier(n))[0];

  const brouillon = S.brouillon(form, CLE, ["accept"]);
  let etape = 0, atteinte = 0, envoi = false;
  form.hidden = false; form.elements.when.min = dans(1); form.elements.when.max = dans(179);
  S.compteurs(form);

  const conseiller = (texte) => { $("guide-dit").textContent = typo(texte); };
  const aller = (k, { focus = true } = {}) => {
    etape = k; atteinte = Math.max(atteinte, k);
    pas.forEach((p, i) => { p.hidden = i !== k; });
    onglets.forEach((b, i) => {
      b.disabled = i > atteinte;
      if (i === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      const fait = i < atteinte && i !== k && PAR_PAS[i].every((n) => !REGLES[n] || !REGLES[n]());
      b.classList.toggle("fait", fait);
      const i1 = b.querySelector("i"); if (fait) i1.innerHTML = icone("coche"); else i1.textContent = i + 1;
      b.setAttribute("aria-label", `Étape ${i + 1} : ${b.lastChild.textContent.trim()}${fait ? ", remplie" : ""}`);
    });
    avant.hidden = k === 0;
    apres.textContent = k === 3 ? "Envoyer la demande" : "Continuer";
    const [id, nom, texte] = GUIDES[k];
    $("guide-image").src = `media/catalogue/characters/${id}.webp`; $("guide-nom").textContent = nom; conseiller(texte);
    if (k === 3) recapituler();
    if (focus) { const h = pas[k].querySelector("h3"); h.focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0 || petit.matches) defiler(form); }
  };
  onglets.forEach((b) => { b.dataset.bip = ""; b.addEventListener("click", () => { const k = Number(b.dataset.aller); for (let i = etape; i < k; i++) { const n = premiereErreur(i); if (n) { aller(i, { focus: false }); viser(form, n); bip("non"); return; } } aller(k); }); });
  avant.addEventListener("click", () => aller(etape - 1));

  // aide et contrôle champ par champ
  form.addEventListener("focusin", (e) => { const g = e.target.closest("[data-champ]"); if (g && !petit.matches && CONSEILS[g.dataset.champ]) conseiller(CONSEILS[g.dataset.champ]); });
  form.addEventListener("focusout", (e) => {
    const g = e.target.closest("[data-champ]"), n = g && g.dataset.champ;
    if (!n || n === "accept" || g.contains(e.relatedTarget)) return;
    if (n === "url" && valeur("url")) { const v = lien(); if (lienValable(v)) form.elements.url.value = v; }
    if (valeurPresente(n)) verifier(n);          // on ne gronde pas un champ encore vide
  });
  const valeurPresente = (n) => (n === "networks" ? true : n === "format" ? !!form.querySelector('[name="format"]:checked') : !!valeur(n));
  const suivre = (e) => {
    const g = e.target.closest("[data-champ]"), n = g && g.dataset.champ;
    if (n && g.querySelector("[aria-invalid]") || (g && g.hasAttribute("aria-invalid"))) verifier(n);
    if (n === "goal") majPuces();
    majFiche();
  };
  form.addEventListener("input", suivre); form.addEventListener("change", suivre);
  const puces = $$('[data-puces="goal"] button', form);
  const majPuces = () => puces.forEach((b) => b.setAttribute("aria-pressed", b.textContent === form.elements.goal.value));
  puces.forEach((b) => { b.dataset.bip = ""; b.addEventListener("click", () => { form.elements.goal.value = b.textContent; verifier("goal"); majPuces(); majFiche(); brouillon.garder(); }); });

  /* ---------- la fiche, comme une fiche de personnage ---------- */
  const NOMS_RESEAUX = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };
  const formatChoisi = () => { const r = form.querySelector('[name="format"]:checked'); return r ? noms.get(r.value) || r.value : ""; };
  const listeReseaux = () => reseaux().map((r) => NOMS_RESEAUX[r]).join(", ");
  const jourVoulu = () => (valeur("when") ? jourLong(new Date(`${valeur("when")}T12:00:00`).getTime()) : "");
  const majFiche = () => {
    $("hf-nom").textContent = valeur("brand") || "Nouvelle marque";
    $("hf-liste").replaceChildren(...[["Mission", valeur("goal")], ["Public", valeur("audience")], ["Format", formatChoisi()], ["Réseaux", listeReseaux()]].filter(([, v]) => v).map(([t, v]) => el("div", {}, el("dt", { texte: t }), el("dd", { texte: v }))));
  };
  const recapituler = () => {
    const blocs = [
      ["Votre marque", 0, [["Marque", valeur("brand")], ["Site ou page", lien()], ["Contact", valeur("contact")], ["E-mail", valeur("email")], ["Entreprise", valeur("company")]]],
      ["Le message", 1, [["À présenter", valeur("product")], ["But", valeur("goal")], ["Public", valeur("audience")], ["À dire", valeur("must_say")], ["À éviter", valeur("must_avoid")], ["Preuves", valeur("proofs")]]],
      ["Le format", 2, [["Format", formatChoisi()], ["Réseaux", listeReseaux()], ["Date souhaitée", jourVoulu() || "Rien ne presse"], ["Budget", valeur("budget")], ["Rediffusion par vous", form.elements.reuse.checked ? "Oui" : "Non"]]]
    ];
    $("recap").replaceChildren(...blocs.map(([titre, k, lignes]) => {
      const b = el("button", { type: "button", class: "btn petit bleu", "aria-label": `Modifier : ${titre}` }, "Modifier");
      b.addEventListener("click", () => aller(k));
      return el("section", {}, el("header", {}, el("h4", { texte: titre }), b), el("dl", {}, ...lignes.filter(([, v]) => v).flatMap(([t, v]) => [el("dt", { texte: t }), el("dd", { texte: v })])));
    }));
  };

  /* ---------- envoi ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (envoi) return;
    dit.replaceChildren();
    if (etape < 3) { const n = premiereErreur(etape); if (n) { viser(form, n); bip("non"); } else { brouillon.garder(); aller(etape + 1); } return; }
    for (let k = 0; k < 4; k++) { const n = premiereErreur(k); if (n) { if (k !== 3) aller(k, { focus: false }); viser(form, n); bip("non"); return; } }
    const corps = {
      brand: valeur("brand"), contact: valeur("contact"), email: valeur("email"), company: valeur("company"), url: lien(), product: valeur("product"), goal: valeur("goal"), audience: valeur("audience"),
      format: form.querySelector('[name="format"]:checked').value, networks: reseaux(), when: valeur("when"), must_say: valeur("must_say"), must_avoid: valeur("must_avoid"), proofs: valeur("proofs"),
      reuse: form.elements.reuse.checked, budget: valeur("budget"), accept: true, website: form.elements.website.value, elapsed: S.ecoule()
    };
    envoi = true; apres.disabled = true; avant.disabled = true; apres.textContent = "Envoi en cours"; brouillon.garder();
    try {
      const r = await appeler("/devis", corps);
      if (!r.id || !r.key) throw new S.Souci("", { absent: true });
      commande.garder(r.id, r.key, corps.brand); brouillon.clore(); bip("fin");
      etudier({ id: r.id, key: r.key });
    } catch (err) {
      bip("non");
      const k = PAR_PAS.findIndex((l) => l.includes(err.champ));
      if (err.message && k >= 0) { if (k !== 3) aller(k, { focus: false }); dire(form, err.champ, err.message); viser(form, err.champ); }
      else if (err.message) dit.replaceChildren(panne(`${err.message} Votre fiche est gardée dans ce navigateur.`, "La demande n'est pas partie"));
      else dit.replaceChildren(panne("Votre demande n'est pas partie, mais rien n'est perdu : votre fiche est gardée dans ce navigateur. Réessayez dans quelques minutes, ou écrivez-nous à cette adresse."));
    } finally { envoi = false; apres.disabled = false; avant.disabled = false; apres.textContent = etape === 3 ? "Envoyer la demande" : "Continuer"; }
  });

  /* ---------- Claude étudie la demande ---------- */
  const etudier = async (c) => {
    const bloc = $("etude"), titre = $("etude-titre"), texte = $("etude-texte"), debut = Date.now(), page = commande.page(c);
    $("h-demande").textContent = "Votre demande est partie"; $("h-demande").nextElementSibling.hidden = true;
    form.remove(); $("brouillon").hidden = true; $("en-cours").hidden = true; bloc.hidden = false;
    $("etude-id").textContent = c.id; $("etude-suivre").href = page;
    titre.focus({ preventScroll: true }); defiler($("demande"));
    const montre = setInterval(() => { const s = Math.round((Date.now() - debut) / 1000); $("etude-duree").textContent = s < 60 ? `${s} seconde${s > 1 ? "s" : ""}` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}`; }, 1000);
    while (Date.now() - debut < 180000) {
      await S.attendre(4000);
      let d;
      try { d = await appeler(`/devis/${encodeURIComponent(c.id)}?key=${encodeURIComponent(c.key)}`); } catch { continue; }
      if (d.status === "etude") continue;
      clearInterval(montre); $("etude-attente").hidden = true; bip(d.status === "propose" ? "fin" : "menu");
      titre.textContent = typo({ propose: "Votre proposition est prête", a_revoir: "Wantre regarde votre demande" }[d.status] || "La réponse est arrivée");
      texte.textContent = typo(d.quote && d.quote.idea ? d.quote.idea : d.message || "Elle s'ouvre sur votre page de suivi.");
      if (d.quote) texte.before(el("p", { class: "gros", texte: euros(d.quote.price_cents) }));
      $("etude-image").src = `media/catalogue/characters/${d.status === "propose" ? "florin" : "camomille"}.webp`;
      texte.after(el("p", { class: "indice", texte: "Votre page de suivi s'ouvre toute seule dans quelques secondes." }));
      const suite = $("etude-suivre"); suite.className = "btn jaune"; suite.textContent = d.status === "propose" ? "Voir la proposition" : "Lire la réponse";
      setTimeout(() => location.assign(page), 5000);
      return;
    }
    clearInterval(montre); $("etude-attente").hidden = true;
    titre.textContent = "L'étude prend un peu plus de temps";
    texte.textContent = typo("Votre demande est bien enregistrée. La réponse arrivera aussi par e-mail : vous pouvez fermer cette page.");
  };

  /* ---------- départ ---------- */
  const enCours = commande.lire();
  if (enCours) { const r = $("en-cours"); r.hidden = false; r.querySelector("p").textContent = typo(`Vous avez déjà une demande sur ce navigateur : ${enCours.id}${enCours.brand ? `, pour ${enCours.brand}` : ""}.`); r.querySelector("a").href = commande.page(enCours); }
  if (brouillon.repris) {
    const r = $("brouillon"); r.hidden = false;
    r.querySelector("button").addEventListener("click", () => { brouillon.remettre(); PAR_PAS.flat().forEach((n) => dire(form, n, "")); r.hidden = true; atteinte = 0; majPuces(); majFiche(); aller(0); });
    while (atteinte < 3 && PAR_PAS[atteinte].every((n) => !REGLES[n] || !REGLES[n]())) atteinte += 1;
  }
  majPuces(); majFiche(); aller(atteinte === 3 ? 0 : atteinte, { focus: false });
  cartes.addEventListener("click", (e) => { const a = e.target.closest("[data-choisir]"); if (!a) return; const r = $$('[name="format"]', form).find((x) => x.value === a.dataset.choisir); if (r && !fermee) { r.checked = true; dire(form, "format", ""); majFiche(); brouillon.garder(); } });
  $$('.hud-nav a[href^="#"]').forEach((a) => { const cible = document.querySelector(a.getAttribute("href")); new IntersectionObserver(([x]) => a.toggleAttribute("aria-current", x.isIntersecting), { rootMargin: "-45% 0px -50% 0px" }).observe(cible); });
})();
