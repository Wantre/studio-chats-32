// La borne de retrait : obtient le code après le paiement, le vérifie, télécharge les morceaux chiffrés, les déchiffre ici et enregistre le pack.
(() => {
  const { C, $$, bip, changerIcone } = window.SC;
  const $ = (id) => document.getElementById(id);
  const COFFRE = C.vault || "../studio-chats-32-coffre/", MEMOIRE = "studio-chats-32-code", ACHAT = "studio-chats-32-achat", TEMOIN = "studio-chats-32";
  const form = $("form-code"), champ = $("code"), connu = $("code-connu"), grand = $("code-grand"), codeDit = $("code-dit"), verifier = $("verifier"), packDit = $("pack-dit"), bouton = $("telecharger"), charge = $("charge"), jauge = $("jauge");

  const octets = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const nettoyer = (t) => (t || "").toUpperCase().replace(/[\s\-‐-―]/g, "");
  const enGroupes = (t) => { const brut = t.trim().toUpperCase(); return brut.includes("-") ? brut : nettoyer(brut).replace(/(.{4})(?=.)/g, "$1-"); };
  const mo = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} Go` : n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} Mo` : `${Math.max(1, Math.round(n / 1e3))} ko`).replace(".", ",");
  const dire = (ou, texte, genre = "") => { ou.className = `dit ${genre}`; ou.textContent = texte; };
  const memoire = { lire(c = MEMOIRE) { try { return localStorage.getItem(c); } catch { return null; } }, ecrire(v, c = MEMOIRE) { try { localStorage.setItem(c, v); } catch { /* navigation privée */ } }, vider(c = MEMOIRE) { try { localStorage.removeItem(c); } catch { /* rien */ } } };
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  class Souci extends Error {}

  let manifeste, cle, travail = null, occupe = false;

  /* ---------- le code ---------- */
  const lireManifeste = async () => {
    for (let essai = 0; ; essai++) {
      try {
        const r = await fetch(`${COFFRE}manifest.json`, { cache: "no-cache" });
        if (!r.ok) throw new Error(r.status);
        return await r.json();
      } catch { if (essai >= 2) throw new Souci("La borne ne répond pas. Vérifiez votre connexion, puis réessayez dans un instant."); await attendre(500 * (essai + 1)); }
    }
  };
  const deriver = async (code, m) => {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: octets(m.salt), iterations: m.iterations }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  };
  const ouvrir = (k, iv, donnees) => crypto.subtle.decrypt({ name: "AES-GCM", iv: octets(iv) }, k, donnees);

  // « sûr » : code venu du paiement ou déjà gardé ici. On ne le cache jamais, même si le coffre ne répond pas.
  const montrerCode = (joli) => { grand.textContent = joli; form.hidden = true; connu.hidden = false; };
  const reessayer = $("reessayer");
  const essayer = async (saisie, sur = false) => {
    const code = nettoyer(saisie);
    reessayer.hidden = true;
    if (sur && code) montrerCode(enGroupes(saisie));
    if (!code) { dire(codeDit, "Écrivez votre code dans la case.", "mal"); champ.focus(); return; }
    if (!window.isSecureContext || !crypto.subtle) { dire(codeDit, "Ce navigateur ne peut pas déchiffrer le pack. Ouvrez cette page avec Edge, Chrome ou Firefox à jour.", "mal"); return; }
    verifier.disabled = true; dire(codeDit, "Vérification du code…");
    try {
      manifeste = await lireManifeste();
      const k = await deriver(code, manifeste);
      let temoin = "";
      try { temoin = new TextDecoder().decode(await ouvrir(k, manifeste.check.iv, octets(manifeste.check.data))); } catch { /* mauvais code */ }
      if (temoin !== TEMOIN) throw new Souci("Ce code n'est pas reconnu. Vérifiez chaque caractère, sans confondre le zéro et la lettre O.");
      cle = k;
      const joli = enGroupes(saisie);
      memoire.ecrire(joli);
      montrerCode(joli);
      dire(codeDit, "Code reconnu. Votre pack est prêt.", "bien");
      montrerPack(); bip("valide");
    } catch (e) {
      $("etape-pack").hidden = true;
      if (sur) { dire(codeDit, `${e instanceof Souci && !e.message.startsWith("Ce code") ? e.message.split(". ")[0] : "Le pack ne s'ouvre pas encore avec ce code"}. Votre code reste gardé ici. Réessayez dans un instant.`, "mal"); reessayer.hidden = false; return; }
      form.hidden = false; connu.hidden = true; champ.value = enGroupes(saisie);
      dire(codeDit, e instanceof Souci ? e.message : "La borne n'a pas pu lire ce code. Rechargez la page, puis réessayez.", "mal");
      champ.setAttribute("aria-invalid", "true");
    } finally { verifier.disabled = false; }
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); essayer(champ.value); });
  champ.addEventListener("input", () => champ.removeAttribute("aria-invalid"));
  const copie = (bouton, source) => {
    const dit = $(bouton).querySelector("span"), texte = dit.textContent;
    $(bouton).addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($(source).textContent); dit.textContent = "Copié"; } catch { getSelection().selectAllChildren($(source)); dit.textContent = "Faites Ctrl + C"; }
      setTimeout(() => { dit.textContent = texte; }, 2200);
    });
  };
  copie("copier", "code-grand"); copie("copier-adresse", "adresse");
  reessayer.addEventListener("click", () => essayer(grand.textContent, true));
  $("autre").addEventListener("click", () => {
    if (occupe) return;
    memoire.vider(); cle = null; travail = null; reessayer.hidden = true;
    connu.hidden = true; form.hidden = false; $("etape-pack").hidden = true; champ.value = ""; dire(codeDit, ""); champ.focus();
  });

  /* ---------- le pack ---------- */
  const montrerPack = () => {
    const m = manifeste, jour = m.date ? new Date(`${m.date}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
    $("etape-pack").hidden = false;
    $("pack-infos").textContent = `Version ${m.version}${jour ? ` du ${jour}` : ""}. Un fichier ZIP de ${mo(m.size)}.`;
    const n = $("nouveautes"); n.hidden = !(m.changes && m.changes.length);
    if (!n.hidden) n.querySelector("ul").replaceChildren(...m.changes.map((t) => { const li = document.createElement("li"); li.textContent = t; return li; }));
    travail = null; charge.hidden = true; bouton.textContent = "Télécharger le pack"; dire(packDit, "");
  };
  const avancer = (fait, texte) => {
    const total = manifeste.chunks.reduce((s, c) => s + c.size, 0) || 1, k = Math.min(100, Math.floor((fait / total) * 100));
    jauge.firstElementChild.style.width = `${Math.min(100, (fait / total) * 100)}%`; jauge.setAttribute("aria-valuenow", k);
    $("pourcent").textContent = `${k} %`; $("detail").textContent = texte;
  };
  // un morceau : téléchargé, déchiffré, trois essais
  const prendre = async (c, n, avant) => {
    for (let essai = 1; ; essai++) {
      try {
        const r = await fetch(COFFRE + c.file, essai > 1 ? { cache: "reload" } : {});
        if (!r.ok) throw new Error(`statut ${r.status}`);
        const lecteur = r.body.getReader(), parts = []; let recu = 0;
        for (;;) {
          const { done, value } = await lecteur.read();
          if (done) break;
          parts.push(value); recu += value.length;
          avancer(avant + Math.min(recu, c.size), `Bloc ${n + 1} sur ${manifeste.chunks.length}`);
        }
        return new Uint8Array(await ouvrir(cle, c.iv, await new Blob(parts).arrayBuffer()));
      } catch (e) {
        if (essai >= 3) throw new Souci(`Le bloc ${n + 1} n'est pas arrivé entier. Vérifiez votre connexion, puis cliquez sur « Reprendre » : ce qui est déjà reçu est gardé.`);
        avancer(avant, `Bloc ${n + 1} : nouvel essai`); await attendre(700 * essai);
      }
    }
  };
  const retenir = (e) => { e.preventDefault(); e.returnValue = ""; };

  bouton.addEventListener("click", async () => {
    if (occupe || !cle) return;
    if (!travail) {
      let flux = null;
      if (window.showSaveFilePicker) {
        try { const f = await showSaveFilePicker({ suggestedName: manifeste.name, types: [{ description: "Archive ZIP", accept: { "application/zip": [".zip"] } }] }); flux = await f.createWritable(); }
        catch (e) { if (e.name === "AbortError") { dire(packDit, "Enregistrement annulé. Cliquez à nouveau quand vous voulez."); return; } flux = null; }
      }
      travail = { flux, parts: [], bloc: 0, recu: 0, ecrit: 0 };
    }
    occupe = true; bouton.disabled = true; $("autre").disabled = true; bouton.textContent = "Téléchargement en cours"; charge.hidden = false; dire(packDit, "Gardez cette page ouverte jusqu'à la fin."); addEventListener("beforeunload", retenir);
    try {
      const t = travail, blocs = manifeste.chunks;
      for (; t.bloc < blocs.length; t.bloc++) {
        const clair = await prendre(blocs[t.bloc], t.bloc, t.recu);
        try { if (t.flux) await t.flux.write(clair); else t.parts.push(new Blob([clair])); } catch { travail = null; throw new Souci("Le fichier n'a pas pu être écrit. Vérifiez la place libre sur votre disque, puis recommencez."); }
        t.recu += blocs[t.bloc].size; t.ecrit += clair.length;
      }
      if (t.ecrit !== manifeste.size) { travail = null; if (t.flux) await t.flux.abort(); throw new Souci("Le fichier reçu n'est pas complet. Une nouvelle version vient peut-être de sortir : rechargez la page, puis recommencez."); }
      if (t.flux) await t.flux.close();
      else { const url = URL.createObjectURL(new Blob(t.parts, { type: "application/zip" })), a = document.createElement("a"); a.href = url; a.download = manifeste.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
      travail = null; avancer(Infinity, "Terminé"); bip("fin");
      dire(packDit, `${manifeste.name} est enregistré. Passez à l'installation, juste en dessous.`, "bien");
      bouton.textContent = "Télécharger à nouveau";
    } catch (e) {
      bip("non");
      dire(packDit, e instanceof Souci ? e.message : "Le téléchargement s'est arrêté. Recommencez dans un instant.", "mal");
      bouton.textContent = travail ? "Reprendre" : "Recommencer";
    } finally { occupe = false; bouton.disabled = false; $("autre").disabled = false; removeEventListener("beforeunload", retenir); }
  });

  /* ---------- après le paiement : deux chemins en parallèle jusqu'au code ---------- */
  const SERVICE = (C.deliver || "").replace(/\/$/, ""), SCELLES = C.keys || "";
  const chercher = (url) => fetch(url, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined });
  const empreinte = async (t) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  const hexa = (o) => [...o].map((x) => x.toString(16).padStart(2, "0")).join("");
  const demanderService = async (session) => {
    const r = await chercher(`${SERVICE}/retrait?session=${encodeURIComponent(session)}`);
    if (r.status !== 200) return "";
    const { code } = await r.json();
    return typeof code === "string" ? code.trim() : "";
  };
  const ouvrirScelle = async (session) => {
    const r = await chercher(`${SCELLES}${hexa(await empreinte(`nom:${session}`))}.json?t=${Date.now()}`);
    if (!r.ok) return "";
    const { iv, data } = await r.json(), k = await crypto.subtle.importKey("raw", await empreinte(`cle:${session}`), "AES-GCM", false, ["decrypt"]);
    return new TextDecoder().decode(await ouvrir(k, iv, octets(data))).trim();
  };

  // « discret » : un autre code est déjà affiché, on attend le nouveau sans rien cacher
  const attendreCode = async (session, discret) => {
    const attente = $("attente"), debut = Date.now();
    let trouve = "";
    memoire.ecrire(session, ACHAT);
    attente.hidden = discret;
    const tard = setTimeout(() => {
      $("attente-titre").textContent = "Votre paiement est enregistré chez Stripe";
      $("attente-texte").textContent = "La remise du code peut prendre jusqu'à quelques heures si notre machine redémarre. Gardez cette page ouverte, ou revenez plus tard avec la même adresse : votre code s'affichera ici.";
      $("adresse").textContent = `${location.origin}${location.pathname}?session=${encodeURIComponent(session)}`;
      $("attente-longue").hidden = false;
    }, 120000);
    const boucle = async (demander, pause) => {
      while (!trouve) {
        let code = "";
        try { code = await demander(session); } catch { /* pas de réponse : on continue */ }
        if (code && !trouve) trouve = code;
        if (!trouve) await attendre(pause());
      }
    };
    const service = SERVICE ? boucle(demanderService, () => (Date.now() - debut < 120000 ? 3000 : 15000)) : new Promise(() => {});
    const scelle = SCELLES ? attendre(3000).then(() => boucle(ouvrirScelle, () => 30000)) : new Promise(() => {});
    await Promise.race([service, scelle]);
    clearTimeout(tard);
    memoire.ecrire(enGroupes(trouve)); memoire.vider(ACHAT);
    history.replaceState(null, "", location.pathname);
    while (occupe) await attendre(500);
    attente.hidden = true;
    essayer(trouve, true);
  };

  /* ---------- départ : achat en cours, sinon code gardé en mémoire ---------- */
  const valable = (s) => (/^[\w-]{8,}$/.test(s || "") ? s : "");
  const nouvelle = valable(new URLSearchParams(location.search).get("session")), garde = memoire.lire(), session = nouvelle || valable(memoire.lire(ACHAT));
  const peutOuvrir = window.isSecureContext && crypto.subtle;
  if (garde && !nouvelle) essayer(garde, true);
  if (session && peutOuvrir) attendreCode(session, !!garde && !nouvelle);
  else if (session) dire(codeDit, "Ce navigateur ne peut pas ouvrir votre pack. Copiez l'adresse de cette page, puis ouvrez-la avec Edge, Chrome ou Firefox à jour.", "mal");
})();
