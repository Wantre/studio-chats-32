// La page des profils : liens des réseaux, avatar de secours, extrait vidéo lancé après tout le reste.
(() => {
  const { C, $$, changerIcone, calme } = window.SC;
  const $ = (id) => document.getElementById(id);
  $$("[data-reseau]").forEach((a) => { const url = C[a.dataset.reseau]; a.parentElement.hidden = !url; if (url) a.href = url; });

  // sans avatar, le chat du site prend la place
  const avatar = $("avatar"), absent = () => avatar.remove();
  if (avatar.complete && !avatar.naturalWidth) absent(); else avatar.addEventListener("error", absent);
  const fond = $("fond"), image = fond.querySelector("img"), bouton = $("fond-pause");
  image.addEventListener("error", () => image.remove());

  const lien = navigator.connection || {};
  const lancer = () => {
    if (calme.matches || lien.saveData || /2g|3g/.test(lien.effectiveType || "")) return;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", tabIndex: -1 });
    v.setAttribute("muted", "");
    v.addEventListener("playing", () => { v.classList.add("pret"); bouton.hidden = false; }, { once: true });
    v.addEventListener("error", () => { v.remove(); bouton.hidden = true; });
    v.src = "media/fond-tel.mp4";
    fond.append(v);
    let arret = false;
    const jouer = () => { const p = v.play(); if (p) p.catch(() => {}); };
    jouer();
    bouton.addEventListener("click", () => { arret = !arret; if (arret) v.pause(); else jouer(); changerIcone(bouton, arret ? "lire" : "pause"); bouton.setAttribute("aria-label", arret ? "Relancer l'extrait" : "Mettre l'extrait en pause"); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) v.pause(); else if (!arret) jouer(); });
  };
  const apres = () => setTimeout(lancer, 1200);
  if (document.readyState === "complete") apres(); else addEventListener("load", apres);

  // les cubes du décor ne servent qu'aux grands écrans : le téléphone ne les télécharge pas
  if (matchMedia("(min-width:900px) and (min-height:600px)").matches) { const s = document.createElement("script"); s.src = "js/decor.js"; document.body.append(s); }
})();
