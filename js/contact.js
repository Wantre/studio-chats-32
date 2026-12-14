// La page contact : réponses immédiates et court message au service.
(() => {
  const { $$, bip, calme, S } = window.SC;
  const { el, typo, appeler, panne, dire, viser, MAILS } = S;
  const $ = (id) => document.getElementById(id);

  /* ---------- réponses immédiates ---------- */
  const blocs = $$("#carte h3 button");
  blocs.forEach((b) => {
    b.dataset.bip = "";
    b.addEventListener("click", () => { const oui = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", oui); $(b.getAttribute("aria-controls")).hidden = !oui; });
    b.addEventListener("keydown", (e) => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!n) return; e.preventDefault(); blocs[(blocs.indexOf(b) + n + blocs.length) % blocs.length].focus(); });
  });

  /* ---------- le message ---------- */
  const form = $("form"), dit = $("contact-dit"), envoyer = $("envoyer"), conseil = $("conseil");
  const valeur = (n) => form.elements[n].value.trim();
  const sujet = () => { const r = form.querySelector('[name="topic"]:checked'); return r ? r.value : ""; };
  const REGLES = {
    topic: () => (sujet() ? "" : "Choisissez un sujet."),
    name: () => (valeur("name").length < 2 ? "Écrivez votre nom." : ""),
    email: () => (!valeur("email") ? "Écrivez votre adresse e-mail." : MAILS.test(valeur("email")) ? "" : "Cette adresse e-mail semble incomplète. Exemple : prenom@exemple.fr"),
    message: () => (valeur("message").length < 10 ? "Écrivez une phrase au moins." : "")
  };
  const verifier = (n) => { const t = REGLES[n](); dire(form, n, t); return !t; };
  const AIDES = {
    code: ["Essayez d'abord ", ["retrait.html", "la borne de retrait"], " avec le navigateur de l'achat : elle garde votre code. Sinon, écrivez-nous l'adresse e-mail et la date de l'achat."],
    partenariat: ["Pour une vidéo sponsorisée, ", ["partenaires.html", "la page des marques"], " vous donne une idée de film et un prix. Pour tout le reste, écrivez ici."],
    presse: ["Dites-nous pour quel média vous travaillez, et votre date limite."]
  };
  const aider = () => { const a = AIDES[sujet()]; conseil.hidden = !a; conseil.replaceChildren(...(a || []).map((x) => (Array.isArray(x) ? el("a", { href: x[0], texte: x[1] }) : typo(x)))); };

  const brouillon = S.brouillon(form, "chats32-brouillon-contact");
  const demande = new URLSearchParams(location.search).get("sujet");
  if (demande && !sujet()) { const r = $$('[name="topic"]', form).find((x) => x.value === demande); if (r) r.checked = true; }
  form.hidden = false; S.compteurs(form); aider();

  form.addEventListener("change", (e) => { if (e.target.name === "topic") { dire(form, "topic", ""); aider(); } });
  form.addEventListener("input", (e) => { const g = e.target.closest("[data-champ]"); if (g && g.querySelector("[aria-invalid]")) verifier(g.dataset.champ); });
  form.addEventListener("focusout", (e) => { const g = e.target.closest("[data-champ]"); if (g && g.dataset.champ !== "topic" && e.target.value && e.target.value.trim()) verifier(g.dataset.champ); });

  let envoi = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (envoi) return;
    dit.replaceChildren();
    const faux = Object.keys(REGLES).filter((n) => !verifier(n))[0];
    if (faux) { viser(form, faux); bip("non"); return; }
    const corps = { name: valeur("name"), email: valeur("email"), topic: sujet(), message: valeur("message"), website: form.elements.website.value, elapsed: S.ecoule() };
    envoi = true; envoyer.disabled = true; envoyer.textContent = "Envoi en cours"; brouillon.garder();
    try {
      const r = await appeler("/contact", corps);
      if (!r.ref) throw new S.Souci("", { absent: true });
      bip("fin");
      $("recu-ref").textContent = r.ref;
      $("recu-texte").textContent = typo(`Nous répondons à l'adresse ${corps.email}, le plus souvent dans l'heure. Pensez à regarder dans les courriers indésirables.`);
      form.hidden = true; $("recu").hidden = false;
      $("recu-titre").focus({ preventScroll: true }); $("recu").scrollIntoView({ block: "center", behavior: calme.matches ? "auto" : "smooth" });
      brouillon.remettre(); aider();
    } catch (err) {
      bip("non");
      if (err.message && REGLES[err.champ]) { dire(form, err.champ, err.message); viser(form, err.champ); }
      else if (err.message) dit.replaceChildren(panne(`${err.message} Votre texte reste ici.`, "Le message n'est pas parti"));
      else dit.replaceChildren(panne("Votre message n'est pas parti, mais il est gardé dans ce navigateur. Réessayez dans quelques minutes, ou écrivez-nous à cette adresse."));
    } finally { envoi = false; envoyer.disabled = false; envoyer.textContent = "Envoyer"; }
  });
  $("encore").addEventListener("click", () => { $("recu").hidden = true; form.hidden = false; form.elements.message.focus(); });
})();
