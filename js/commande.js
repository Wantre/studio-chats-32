// Le suivi d'une commande : étapes, proposition, paiement, film à valider, publications, journal.
(() => {
  const { $$, icone, bip, calme, S } = window.SC;
  const { el, ico, typo, appeler, euros, nombre, jour, moment, jourLong, commande, panne, memoire } = S;
  const $ = (id) => document.getElementById(id);
  const ETAPES = ["Demande", "Proposition", "Paiement", "Tournage", "Votre accord", "Programmation", "En ligne"];
  const RESEAUX = { tiktok: ["TikTok", "note"], instagram: ["Instagram", "photo"], youtube: ["YouTube", "ecran"] };
  // par état : titre, chat qui parle, son mot, étape si le service ne la donne pas
  const ETATS = {
    etude: ["Claude étudie votre demande", "filature", "Filature", "Je suis les indices. L'idée n'est jamais loin.", 0],
    refuse: ["Nous ne pouvons pas faire ce film", "rempart", "Rempart", "Pas celui-là. Désolé.", 1],
    a_revoir: ["Wantre regarde votre demande", "camomille", "Camomille", "Une vraie personne prend le relais. Respirez.", 0],
    propose: ["Votre proposition", "florin", "Florin", "J'ai compté deux fois. Le total est juste.", 1],
    expire: ["Cette proposition a expiré", "insomnie", "Insomnie", "J'ai veillé dessus jusqu'au bout.", 1],
    paye: ["Paiement reçu", "florin", "Florin", "Tout est là. Merci !", 3],
    tournage: ["Le tournage est en cours", "indigo", "Indigo", "Je déplace encore un projecteur. Un pixel à gauche.", 3],
    a_valider: ["Votre film est prêt", "apolline", "Apolline", "Regardez-le jusqu'au bout, avec le son. Moi, j'ai un avis.", 4],
    retouche: ["La retouche est en cours", "indigo", "Indigo", "Je l'avais bien dit, pour ce pixel.", 3],
    valide: ["Film validé", "zephyr", "Zéphyr", "Je cours le livrer !", 5],
    programme: ["Votre film est programmé", "zephyr", "Zéphyr", "Le paquet est prêt. Je trépigne.", 5],
    publie: ["Votre film est en ligne", "paillette", "Paillette", "On est en ligne ! En ligne !", 6],
    clos: ["Commande terminée", "ficelle", "Mamie Ficelle", "Un film bien fait se raconte longtemps.", 6]
  };
  const params = new URLSearchParams(location.search);
  let cmd = null, donnees = null, empreinte = "", attendPaye = params.get("paye") === "1", debut = Date.now(), minuterie = 0, occupe = false, dernier = "", recu = false;

  /* ---------- quelle commande ? ---------- */
  const valable = (id, key) => (/^[\w-]{3,40}$/.test(id || "") && /^[\w.~=-]{4,200}$/.test(key || "") ? { id, key } : null);
  const extraire = (t) => {
    const brut = t.trim().replace(/&amp;/g, "&"), q = brut.includes("?") ? brut.slice(brut.indexOf("?")) : brut;
    const p = new URLSearchParams(q.split("#")[0]);
    return valable(p.get("id"), p.get("key"));
  };
  const form = $("retrouver");
  const demander = (titre, texte) => {
    $("suivi").hidden = true; $("charge").hidden = true; form.hidden = false;
    if (titre) { $("retrouver-titre").textContent = typo(titre); $("retrouver-texte").textContent = typo(texte); }
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = form.elements.adresse.value, c = extraire(t);
    if (!c) { S.dire(form, "adresse", t.trim() ? "Cette adresse n'est pas complète. Elle contient « id= » et « key= » : copiez-la en entier." : "Collez l'adresse reçue par e-mail."); S.viser(form, "adresse"); bip("non"); return; }
    S.dire(form, "adresse", ""); ouvrir(c);
  });

  /* ---------- petites briques ---------- */
  const p = (texte, classe) => (texte ? el("p", { texte, class: classe }) : null);
  const attente = (texte) => { const c = el("div", { class: "cube", "aria-hidden": "true" }); c.append(...Array.from({ length: 6 }, () => document.createElement("i"))); return el("div", { class: "patiente" }, c, el("p", { texte })); };
  const reperes = (...l) => { const v = l.filter(([, x]) => x); return v.length ? el("dl", { class: "reperes" }, ...v.map(([t, x]) => el("div", {}, el("dt", { texte: t }), el("dd", { texte: x })))) : null; };
  const lienContact = (texte = "Écrire à Wantre") => el("a", { class: "btn petit bleu", href: "contact.html?sujet=partenariat", texte });
  const jours = (n) => `${n} jour${n > 1 ? "s" : ""}`;

  const lignes = (q) => el("dl", { class: "devis" },
    ...(q.lines || []).map((l) => el("div", {}, el("dt", { texte: l.label }), el("dd", { texte: euros(l.cents) }))),
    el("div", { class: "total" }, el("dt", { texte: "Total, taxes comprises" }), el("dd", { texte: euros(q.price_cents) })));
  const compris = (q) => (q.includes && q.includes.length ? [el("h3", { texte: "Ce qui est compris" }), el("ul", { class: "coche" }, ...q.includes.map((t) => el("li", { texte: t })))] : []);
  const idee = (q) => (q.idea ? el("div", { class: "idee" }, el("b", { texte: "L'idée du film" }), typo(q.idea)) : null);

  const publications = (d) => {
    if (!d.posts || !d.posts.length) return [];
    return [el("h3", { texte: "Les publications" }), el("ul", { class: "publis" }, ...d.posts.map((x) => {
      const [nom, icon] = RESEAUX[x.platform] || [x.platform, "film"], url = S.sure(x.url), la = x.status === "en_ligne";
      const vues = la ? (Number.isFinite(x.views) ? el("output", {}, nombre(x.views), el("small", { texte: x.views > 1 ? "vues" : "vue" })) : el("output", {}, el("small", { texte: "Vues pas encore mesurées" }))) : null;
      return el("li", {}, ico(icon), el("div", {}, el("b", { texte: x.name ? `${nom}, ${x.name}` : nom }), el("small", { texte: !x.at ? (la ? "En ligne" : "Date à venir") : la ? `En ligne depuis le ${moment(x.at)}` : `Prévu le ${moment(x.at)}` })), vues, url ? el("a", { class: "btn petit jaune", href: url, target: "_blank", rel: "noopener", "aria-label": `Voir sur ${nom} (nouvel onglet)` }, "Voir") : null);
    }))];
  };

  // le lecteur garde sa place d'une mise à jour à l'autre
  let lecteur = null, cleLecteur = "";
  const projeter = (v) => {
    const cle = `${v.round}|${String(v.url).split("?")[0]}`;
    if (cle !== cleLecteur) {
      cleLecteur = cle;
      const src = S.adresse(v.url);
      lecteur = el("video", { controls: true, playsInline: true, preload: "metadata", src, poster: v.poster ? S.adresse(v.poster) : null, "aria-label": "Votre film" });
      lecteur.addEventListener("error", () => { if (lecteur.nextElementSibling) return; lecteur.after(el("p", { class: "bandeau", texte: "Le film ne se charge pas. Vérifiez votre connexion, puis rechargez la page." })); });
    }
    return el("div", { class: "cadre" }, lecteur);
  };

  /* ---------- le film à valider ---------- */
  const actes = (d) => {
    const v = d.video, reste = Number(d.retouches_left) || 0, cleTexte = `chats32-retouche-${cmd.id}`;
    const bloc = el("div", { class: "actes" });
    const oui = el("button", { type: "button", class: "btn jaune grand", texte: "Je valide" });
    oui.addEventListener("click", () => { $("confirmer-dit").replaceChildren(); $("confirmer").showModal(); });
    bloc.append(el("div", {}, oui, p("Le film part alors à la programmation.", "sous-btn")));
    if (reste > 0) {
      const f = el("form", { class: "retouche", noValidate: true, autocomplete: "off" },
        el("h3", { texte: "Demander une retouche" }),
        el("div", { class: "champ", "data-champ": "text" },
          el("label", { for: "r-texte", texte: "Que faut-il changer ?" }),
          el("p", { class: "indice", id: "r-aide", texte: `${reste > 1 ? `Il vous reste ${reste} retouches comprises.` : "Il vous reste une retouche comprise. Écrivez tout en une fois."} Notez le moment du film, par exemple « à 12 secondes ».` }),
          el("textarea", { class: "saisir", id: "r-texte", name: "text", maxLength: 600, value: memoire.lire(cleTexte) || "", "aria-describedby": "r-aide r-erreur" }),
          el("span", { class: "compte" }), el("p", { class: "erreur", id: "r-erreur" })),
        el("div", { class: "retouche-dit", role: "alert" }),
        el("button", { type: "submit", class: "btn bleu", texte: "Envoyer la retouche" }));
      const champ = f.elements.text;
      champ.addEventListener("input", () => { if (champ.value) memoire.ecrire(cleTexte, champ.value); else memoire.vider(cleTexte); if (champ.hasAttribute("aria-invalid") && champ.value.trim().length >= 10) S.dire(f, "text", ""); });
      S.compteurs(f);
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const t = champ.value.trim();
        if (t.length < 10) { S.dire(f, "text", "Décrivez le changement en 10 caractères au moins."); champ.focus(); bip("non"); return; }
        await agir("retouche", { text: t }, f.querySelector("button"), f.querySelector(".retouche-dit"), () => memoire.vider(cleTexte), "Envoi en cours");
      });
      bloc.append(f);
    } else bloc.append(el("div", { class: "retouche" }, el("h3", { texte: "Plus de retouche comprise" }), el("p", { texte: "La retouche comprise dans le prix a déjà été faite. Une erreur reste dans le film ? Écrivez-nous avant de valider." }), el("div", {}, lienContact())));
    return bloc;
  };
  const agir = async (quoi, corps, bouton, ou, reussi, texte) => {
    if (occupe) return;
    occupe = true; const avant = bouton.textContent; bouton.disabled = true; bouton.textContent = texte; ou.replaceChildren();
    try {
      const d = await appeler(`/devis/${encodeURIComponent(cmd.id)}/${quoi}?key=${encodeURIComponent(cmd.key)}`, corps);
      reussi(); bip("fin"); afficher(d, true);
    } catch (e) {
      bip("non");
      ou.replaceChildren(e.message ? p(e.message, "bandeau") : panne("Votre réponse n'est pas partie. Réessayez dans un instant, ou écrivez-nous à cette adresse."));
    } finally { occupe = false; bouton.disabled = false; bouton.textContent = avant; }
  };
  const boite = $("confirmer");
  $("c-non").addEventListener("click", () => boite.close());
  boite.addEventListener("click", (e) => { if (e.target === boite) boite.close(); });
  $("c-oui").addEventListener("click", () => agir("valider", {}, $("c-oui"), $("confirmer-dit"), () => boite.close(), "Envoi en cours"));

  /* ---------- un affichage par état ---------- */
  const CORPS = {
    etude: (d) => [p(d.message || "Elle lit votre fiche, cherche une idée et calcule le prix."), Date.now() - debut < 180000 ? attente("La réponse s'affichera ici toute seule.") : p("L'étude prend un peu plus de temps que d'habitude. La réponse arrivera aussi par e-mail : vous pouvez fermer cette page.")],
    refuse: (d) => [d.refusal && d.message !== d.refusal ? p(d.message) : null, p(d.refusal || d.message), p("Vous n'avez rien à payer."), el("div", { class: "rang" }, el("a", { class: "btn bleu", href: "partenaires.html#regles", texte: "Voir ce que nous acceptons" }), lienContact())],
    a_revoir: (d) => [p(d.message || "Votre demande sort de l'ordinaire. Une personne la lit."), p("La réponse arrivera par e-mail, et sur cette page."), ...(d.quote ? propose(d, false) : [])],
    propose: (d) => (d.quote ? [p(d.message), ...propose(d, true)] : [p(d.message), attente("La proposition arrive.")]),
    expire: (d) => [p(d.message || "Le délai pour l'accepter est passé. Rien n'a été débité."), el("div", { class: "rang" }, el("a", { class: "btn jaune", href: "partenaires.html#demande", texte: "Faire une nouvelle demande" }), lienContact())],
    paye: (d) => [p(d.message || "Merci ! Le tournage va commencer."), delais(d)],
    tournage: (d) => [p(d.message || "La troupe joue votre film. Nous vous écrivons dès qu'il est prêt."), delais(d), attente("Cette page se met à jour toute seule.")],
    a_valider: (d) => [p(d.message), ...(d.video ? [reperes(["Réponse attendue avant le", d.video.deadline && moment(d.video.deadline)], ["Durée", d.video.duration && duree(d.video.duration)], ["Version", d.video.round && String(d.video.round)]), el("div", { class: "projection" }, projeter(d.video), actes(d)), p("Sans réponse de votre part, nous vous envoyons une relance. Trois jours après la relance, votre accord est réputé donné.", "indice")] : [attente("Le film arrive.")])],
    retouche: (d) => [p(d.message || "Votre remarque est bien reçue. La nouvelle version arrivera sur cette page."), attente("Cette page se met à jour toute seule."), ...ancien(d, "La version précédente")],
    valide: (d) => [p(d.message || "Merci ! Les dates de publication s'afficheront bientôt ici."), ...publications(d), ...ancien(d, "Votre film")],
    programme: (d) => [p(d.message), ...publications(d), ...ancien(d, "Votre film")],
    publie: (d) => [p(d.message), ...publications(d), ...ancien(d, "Votre film")],
    clos: (d) => [p(d.message || d.refusal), ...publications(d), ...ancien(d, "Votre film")]
  };
  const duree = (s) => (s < 60 ? `${Math.round(s)} secondes` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`);
  const ancien = (d, titre) => (d.video ? [el("h3", { texte: titre }), el("div", { class: "projection" }, projeter(d.video))] : []);
  const delais = (d) => reperes(["Délai prévu", d.quote && d.quote.delivery_days && `${jours(d.quote.delivery_days)} après le paiement`]);
  const propose = (d, achat) => {
    const q = d.quote, pay = S.sure(q.pay);
    return [idee(q), lignes(q), ...compris(q), reperes(["Film livré sous", q.delivery_days && jours(q.delivery_days)], [achat ? "Proposition valable jusqu'au" : "", achat && q.expires && moment(q.expires)]),
      !achat ? null : pay ? el("a", { class: "btn jaune grand", href: pay, texte: `Payer ${euros(q.price_cents)}` }) : attente("Le lien de paiement arrive."),
      !achat ? null : el("p", { class: "sous-btn" }, typo("Paiement sécurisé par Stripe. En payant, vous acceptez cette proposition et les "), el("a", { href: "conditions.html#publicite", texte: "conditions" }), ".")];
  };
  const attendreStripe = () => {
    const tard = Date.now() - debut > 120000, non = el("button", { type: "button", class: "btn petit bleu", texte: "Je n'ai pas payé" });
    non.addEventListener("click", () => { finirPaye(); afficher(donnees, true); });
    return [p(tard ? "La confirmation prend plus de temps que d'habitude. Si vous avez payé, ne recommencez pas : votre paiement est enregistré chez Stripe. Vous recevrez aussi un e-mail." : "Stripe nous confirme votre paiement, en général en quelques secondes. Ne payez pas une deuxième fois."), attente("Vérification toutes les quatre secondes."), el("div", { class: "rang" }, non, tard ? lienContact() : null)];
  };
  const finirPaye = () => { attendPaye = false; history.replaceState(null, "", commande.page(cmd)); };

  /* ---------- affichage complet ---------- */
  const afficher = (d, force) => {
    if (!d || !d.status) return;
    const change = !donnees || d.status !== donnees.status;
    donnees = d;
    if (attendPaye && !["propose", "etude"].includes(d.status)) { finirPaye(); recu = true; bip("fin"); }
    const attend = attendPaye && d.status === "propose";
    const trace = JSON.stringify([d, attend, (attend && Date.now() - debut > 120000) || (d.status === "etude" && Date.now() - debut > 180000)]);
    if (!force && trace === empreinte) return;
    empreinte = trace;
    const [titre, chat, nom, mot, defaut] = ETATS[d.status] || ["Suivi de la commande", "camomille", "Camomille", "Je garde un œil dessus.", 0];
    const n = Number.isInteger(d.step) ? Math.max(0, Math.min(6, d.step)) : defaut, arret = ["refuse", "expire"].includes(d.status), fini = ["publie", "clos"].includes(d.status) && n === 6;
    form.hidden = true; $("charge").hidden = true; $("suivi").hidden = false; $("panne").replaceChildren();

    $("qui").replaceChildren("Commande ", el("b", { textContent: d.id || cmd.id }), d.brand ? `, pour ${d.brand}` : "");
    const par = $("parcours"); par.classList.toggle("arret", arret);
    par.replaceChildren(...ETAPES.map((e, i) => {
      const fait = i < n || fini, ici = i === n && !fini, marque = el("i", { "aria-hidden": "true" });
      if (fait) marque.innerHTML = icone("coche"); else if (ici && arret) marque.innerHTML = icone("fermer"); else marque.textContent = i + 1;
      return el("li", { class: fait ? "fait" : ici ? "ici" : "", "aria-current": ici ? "step" : null }, marque, e);
    }));
    let resume = $("parcours-dit"); if (!resume) { resume = el("p", { class: "parcours-dit", id: "parcours-dit" }); par.after(resume); }
    resume.textContent = typo(fini ? "Sept étapes sur sept : c'est fini" : `Étape ${n + 1} sur 7 : ${ETAPES[n]}`);

    const etat = $("etat"), joue = lecteur && !lecteur.paused, actif = document.activeElement && document.activeElement.id, bornes = actif === "r-texte" ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    const h = el("h2", { id: "etat-titre", tabIndex: -1, texte: attend ? "Nous attendons Stripe" : titre });
    const contenu = attend ? attendreStripe(d) : (CORPS[d.status] || ((x) => [p(x.message), ...publications(x)]))(d);
    etat.replaceChildren(h, ...[recu && !["paye", "refuse", "expire"].includes(d.status) ? p("Paiement reçu. Merci !", "bandeau bien") : null, ...contenu].filter(Boolean));
    if (joue && lecteur.isConnected) { const q = lecteur.play(); if (q) q.catch(() => {}); }
    if (bornes && $("r-texte")) { $("r-texte").focus({ preventScroll: true }); $("r-texte").setSelectionRange(...bornes); }
    else if (change && dernier) { h.focus({ preventScroll: true }); if (h.getBoundingClientRect().top < 0 || h.getBoundingClientRect().top > innerHeight) h.scrollIntoView({ block: "center", behavior: calme.matches ? "auto" : "smooth" }); if (!force) bip("fin"); }
    dernier = d.status;

    // la fiche, à côté
    const copie = el("button", { type: "button", class: "btn petit bleu" }, ico("copier"), el("span", { texte: "Copier mon suivi" }));
    copie.addEventListener("click", () => S.copier(new URL(commande.page(cmd), location.href).href, copie));
    const q = d.quote;
    $("cote").replaceChildren(
      el("div", { class: "qui-parle" }, el("div", { class: "portrait" }, el("img", { src: `media/catalogue/characters/${chat}.webp`, width: 360, height: 360, alt: "" })), el("div", { class: "bulle" }, el("b", { texte: nom }), typo(mot))),
      el("div", { class: "panneau" }, el("h3", { texte: d.brand || "Votre commande" }), el("dl", {}, ...[["Format", d.format_name || d.format], ["Prix", q && euros(q.price_cents)], ["Numéro", d.id || cmd.id]].filter(([, v]) => v).map(([t, v]) => el("div", {}, el("dt", { texte: t }), el("dd", { texte: v })))), copie, el("p", { class: "indice", texte: "Cette adresse ouvre votre commande. Gardez-la pour vous." })),
      el("div", { class: "panneau" }, el("h3", { texte: "Une question ?" }), el("p", { texte: "Claude, une intelligence artificielle, suit votre commande et vous répond. Wantre relit les cas particuliers." }), lienContact("Écrire un message")));

    const j = $("journal"), ev = (d.events || []).slice().sort((a, b) => b.ts - a.ts);
    j.hidden = !ev.length;
    j.querySelector("ol").replaceChildren(...ev.map((x) => el("li", {}, el("time", { dateTime: S.date(x.ts).toISOString(), texte: `${S.date(x.ts).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} à ${S.heure(x.ts)}` }), el("span", { texte: x.text }))));
    document.title = `${attend ? "Paiement en cours" : titre}, commande ${d.id || cmd.id}`;
  };

  /* ---------- interroger le service ---------- */
  const rythme = () => {
    const s = donnees && donnees.status, t = Date.now() - debut;
    if (attendPaye) return t < 600000 ? 4000 : 20000;
    if (!s) return 8000;
    if (s === "etude" || (s === "propose" && donnees.quote && !donnees.quote.pay)) return t < 180000 ? 4000 : 20000;
    return ["clos", "refuse", "expire"].includes(s) ? 0 : 30000;
  };
  const prevoir = () => { clearTimeout(minuterie); const r = rythme(); if (r && !document.hidden) minuterie = setTimeout(lire, r); };
  const lire = async () => {
    clearTimeout(minuterie);
    if (occupe) return prevoir();
    const c = cmd;
    try {
      const d = await appeler(`/devis/${encodeURIComponent(c.id)}?key=${encodeURIComponent(c.key)}`);
      if (c !== cmd || occupe) return prevoir();
      $("bandeau").replaceChildren();
      commande.garder(c.id, c.key, d.brand || "");
      afficher(d);
    } catch (e) {
      if (c !== cmd) return;
      if (!e.absent && [401, 403, 404, 410, 400].includes(e.statut)) {
        const garde = commande.lire(); if (garde && garde.id === c.id) commande.oublier();
        cmd = null; $("panne").replaceChildren();
        demander("Commande introuvable", "Cette adresse ne correspond à aucune commande. Elle a peut-être été coupée. Reprenez-la dans l'e-mail reçu, en entier.");
        $("retrouver-titre").focus({ preventScroll: true });
        return;
      }
      if (donnees) $("bandeau").replaceChildren(p("Le service ne répond pas pour l'instant. Ce que vous voyez date du dernier contact. Nouvel essai dans quelques secondes.", "bandeau"));
      else { $("charge").hidden = true; $("panne").replaceChildren(panne(e.message || "Votre commande est bien gardée, mais nous ne pouvons pas la lire pour l'instant. Cette page réessaie toute seule. Si c'est urgent, écrivez-nous à cette adresse.")); }
    }
    prevoir();
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && cmd && rythme()) lire(); else if (document.hidden) clearTimeout(minuterie); });

  const ouvrir = (c) => {
    cmd = c; donnees = null; empreinte = ""; dernier = ""; debut = Date.now();
    form.hidden = true; $("suivi").hidden = true; $("charge").hidden = false; $("panne").replaceChildren();
    if (!attendPaye) history.replaceState(null, "", commande.page(c));
    lire();
  };

  const depart = valable(params.get("id"), params.get("key")), garde = commande.lire();
  if (depart) ouvrir(depart);
  else if (garde && !params.get("id")) ouvrir({ id: garde.id, key: garde.key });
  else demander(params.get("id") ? "Adresse incomplète" : "", "Il manque un morceau à cette adresse. Reprenez-la dans l'e-mail reçu, en entier.");
})();
