// Le service des commandes et des messages : appels, dates, brouillons, champs. Partagé par partenaires, commande et contact.
(() => {
  const { C, $$, icone, bip } = window.SC;
  const SERVICE = (C.deliver || "").replace(/\/$/, ""), MAIL = C.mail || "";
  const arrivee = Date.now();

  // espaces insécables : la ponctuation française ne passe jamais seule à la ligne
  const typo = (t) => String(t == null ? "" : t).replace(/« /g, "« ").replace(/ ([»:;?!€%])/g, " $1").replace(/\be-mail(?![\w.-]*@)/g, "e-\u2060mail");
  // une balise, ses attributs, ses enfants. « texte » passe par textContent : rien du service n'est lu comme du HTML
  const el = (balise, attrs = {}, ...enfants) => {
    const e = document.createElement(balise);
    for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === "texte") e.textContent = typo(v); else if (k === "class") e.className = v; else if (k in e && typeof e[k] !== "object") e[k] = v; else e.setAttribute(k, v); }
    e.append(...enfants.filter((x) => x != null && x !== false));
    return e;
  };
  const ico = (nom) => { const i = el("i", { class: "ico" }); i.innerHTML = icone(nom); return i; };

  /* ---------- appels ---------- */
  class Souci extends Error { constructor(texte, infos = {}) { super(texte); Object.assign(this, { champ: "", statut: 0, absent: false }, infos); } }
  const appeler = async (chemin, corps, delai = corps ? 30000 : 12000) => {
    if (!SERVICE) throw new Souci("", { absent: true });
    const arret = new AbortController(), m = setTimeout(() => arret.abort(), delai);
    let r, d = null;
    try {
      r = await fetch(SERVICE + chemin, { method: corps ? "POST" : "GET", cache: "no-store", credentials: "omit", signal: arret.signal, ...(corps ? { headers: { "content-type": "application/json" }, body: JSON.stringify(corps) } : {}) });
      d = await r.json().catch(() => null);
    } catch { throw new Souci("", { absent: true }); } finally { clearTimeout(m); }
    const dit = d && typeof d.error === "string" ? d.error : "";
    if (r.ok && d && typeof d === "object" && !dit) return d;
    // une phrase du service se montre telle quelle ; une panne brute devient notre message honnête
    const affichable = dit && [200, 400, 409, 413, 422, 429, 503].includes(r.status);
    throw new Souci(affichable ? dit : "", { champ: (d && d.field) || "", statut: r.status, absent: !affichable && ![401, 403, 404, 410].includes(r.status) });
  };
  const adresse = (chemin) => { try { const u = new URL(chemin, `${SERVICE}/`); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; } };
  const sure = (url) => { try { const u = new URL(url); return u.protocol === "https:" ? u.href : ""; } catch { return ""; } };

  /* ---------- nombres et dates ---------- */
  const date = (ts) => new Date(ts < 1e12 ? ts * 1000 : ts);
  const jour = (ts) => date(ts).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const heure = (ts) => { const d = date(ts); return `${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2, "0")}`; };
  const moment = (ts) => `${jour(ts)} à ${heure(ts)}`;
  const jourLong = (ts) => date(ts).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const euros = (c) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(c / 100);
  const nombre = (n) => Number(n).toLocaleString("fr-FR");

  /* ---------- mémoire du navigateur ---------- */
  const memoire = {
    lire(c) { try { return JSON.parse(localStorage.getItem(c)); } catch { return null; } },
    ecrire(c, v) { try { localStorage.setItem(c, JSON.stringify(v)); return true; } catch { return false; } },
    vider(c) { try { localStorage.removeItem(c); } catch { /* navigation privée */ } }
  };
  const COMMANDE = "chats32-commande";
  const commande = {
    lire() { const c = memoire.lire(COMMANDE); return c && c.id && c.key ? c : null; },
    garder(id, key, brand = "") { memoire.ecrire(COMMANDE, { id, key, brand }); },
    oublier() { memoire.vider(COMMANDE); },
    page: (c) => `commande.html?id=${encodeURIComponent(c.id)}&key=${encodeURIComponent(c.key)}`
  };

  /* ---------- copier ---------- */
  const copier = async (texte, bouton, source) => {
    const dit = bouton.querySelector("span") || bouton, avant = bouton.dataset.texte || dit.textContent;
    bouton.dataset.texte = avant;
    try { await navigator.clipboard.writeText(texte); dit.textContent = "Copié"; } catch { if (source) getSelection().selectAllChildren(source); dit.textContent = "Faites Ctrl + C"; }
    setTimeout(() => { dit.textContent = avant; }, 2200);
  };
  const courriel = () => {
    const code = el("code", { textContent: MAIL }), b = el("button", { type: "button", class: "btn petit jaune" }, ico("copier"), el("span", { texte: "Copier l'adresse" }));
    b.addEventListener("click", () => copier(MAIL, b, code));
    return el("div", { class: "courriel" }, code, b);
  };
  // le message honnête quand le service ne répond pas
  const panne = (texte, titre = "Le service ne répond pas") => el("div", { class: "panne" }, el("h3", { texte: titre }), el("p", { texte }), MAIL ? courriel() : null);

  /* ---------- champs ---------- */
  const groupe = (form, nom) => form.querySelector(`[data-champ="${nom}"]`);
  const dire = (form, nom, texte) => {
    const g = groupe(form, nom);
    if (!g) return false;
    const e = g.querySelector(".erreur"), cible = g.matches("fieldset") ? g : g.querySelector("input,textarea,select");
    e.textContent = typo(texte);
    if (texte) cible.setAttribute("aria-invalid", "true"); else cible.removeAttribute("aria-invalid");
    return true;
  };
  const viser = (form, nom) => {
    const g = groupe(form, nom), c = g && g.querySelector("input:not([type=hidden]),textarea,select");
    if (!c) return;
    g.scrollIntoView({ block: "center" }); c.focus({ preventScroll: true });
  };
  const MAILS = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;.]{2,}$/;

  // le brouillon suit la saisie ; rien n'est perdu si la page se ferme ou si l'envoi échoue
  const brouillon = (form, cle, sauf = []) => {
    const lire = () => { const d = {}; for (const c of form.elements) { if (!c.name || sauf.includes(c.name) || c.name === "website") continue; if (c.type === "checkbox" && c.dataset.liste != null) { d[c.name] = d[c.name] || []; if (c.checked) d[c.name].push(c.value); } else if (c.type === "checkbox") d[c.name] = c.checked; else if (c.type === "radio") { if (c.checked) d[c.name] = c.value; } else d[c.name] = c.value; } return d; };
    const depart = JSON.stringify(lire());
    let m = 0, envoye = false;
    const garder = () => { clearTimeout(m); if (envoye) return; const d = JSON.stringify(lire()); if (d === depart) memoire.vider(cle); else memoire.ecrire(cle, JSON.parse(d)); };
    const poser = (d, tout) => { for (const c of form.elements) { if (!c.name || (!tout && !(c.name in d)) || sauf.includes(c.name)) continue; const v = d[c.name]; if (c.type === "checkbox") c.checked = Array.isArray(v) ? v.includes(c.value) : !!v; else if (c.type === "radio") c.checked = c.value === v; else c.value = typeof v === "string" ? v : ""; } };
    const ancien = memoire.lire(cle);
    if (ancien && typeof ancien === "object") poser(ancien);
    form.addEventListener("input", () => { clearTimeout(m); m = setTimeout(garder, 250); });
    form.addEventListener("change", garder);
    addEventListener("pagehide", garder);
    return { repris: !!ancien, garder, lire, effacer() { clearTimeout(m); memoire.vider(cle); }, clore() { envoye = true; clearTimeout(m); memoire.vider(cle); }, remettre() { poser(JSON.parse(depart), true); memoire.vider(cle); } };
  };
  // compteur discret, visible quand la limite approche
  const compteurs = (form) => $$("[maxlength]", form).forEach((c) => {
    const sortie = c.closest("[data-champ]") && c.closest("[data-champ]").querySelector(".compte");
    if (!sortie) return;
    const maj = () => { const reste = c.maxLength - c.value.length; sortie.textContent = reste < Math.max(40, c.maxLength * .2) ? `${reste} caractère${reste > 1 ? "s" : ""} restant${reste > 1 ? "s" : ""}` : ""; };
    c.addEventListener("input", maj); maj();
  });

  window.SC.S = { appeler, Souci, adresse, sure, el, ico, typo, date, jour, moment, jourLong, euros, nombre, memoire, commande, heure, copier, panne, dire, viser, brouillon, compteurs, MAIL, MAILS, bip, ecoule: () => Date.now() - arrivee, attendre: (ms) => new Promise((r) => setTimeout(r, ms)) };
})();
