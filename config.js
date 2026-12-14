// Réglages de la boutique. Tout ce qui change se trouve ici.
window.STUDIO = {
  pay: "https://buy.stripe.com/9B6eVe3RU61JaEvbKj9ws09",                                   // lien de paiement Stripe ; vide : le bouton dit « Bientôt disponible »
  price: "29 €",
  contact: "https://github.com/Wantre/studio-chats-32/issues",
  version: "1.0",
  vault: "../studio-chats-32-coffre/",       // dossier des fichiers chiffrés lu par la borne de retrait
  deliver: "https://chats32.cinevr.net",     // service qui remet le code après le paiement
  keys: "https://raw.githubusercontent.com/Wantre/studio-chats-32-retraits/main/cles/"   // codes scellés, si le service ne répond pas
};
