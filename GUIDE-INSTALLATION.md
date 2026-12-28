# Guide d'installation — ton appli de devis

Salut ! Ce guide te montre, pas à pas, comment mettre ton appli en route.
Tu n'as rien à payer. Compte environ 15 minutes la première fois.
**Ne donne tes codes à personne** : tu te connectes toujours sur les pages
officielles de Google et de GitHub, toi-même.

Ton appli, c'est :

- **Clients** : fiche simple (nom, prénom, adresse, téléphone, e-mail),
  bouton **« Envoyer la date du rendez-vous »**, bouton **« Passer au devis »**.
- **Devis** : tu fais ton devis, tu appuies sur **« Envoyer par mail »**.
  Ton client reçoit le PDF avec deux gros boutons :
  **« Signer le devis »** et **« Refuser le devis »**.
  Dans les deux cas, **tu reçois un mail d'alerte**, et le statut se met
  à jour tout seul dans l'appli.
- **Factures** : un devis accepté se transforme en facture en un geste.
- **Accueil** : ton tableau de bord (devis en attente, acceptés, refusés,
  factures payées, avec le nombre et le montant).

Tes données (clients, devis, factures) restent **dans ton téléphone**.
Elles ne partent que vers le programme Google que tu installes toi-même,
au moment où tu envoies un devis ou un rendez-vous. Seule exception :
quand tu tapes une adresse, les suggestions viennent de la Base Adresse
Nationale (service public français).

---

## Étape 1 — Installer le programme Google (le « facteur »)

C'est un petit programme gratuit, branché sur ton Gmail. C'est lui qui
envoie les mails et reçoit les signatures. Fais-le sur ton ordinateur,
c'est plus facile.

1. Va sur **script.google.com** et connecte-toi avec ton compte Gmail pro
   (lunivers.renovation@gmail.com).
2. Clique sur **« Nouveau projet »**.
3. En haut, clique sur le nom du projet et renomme-le :
   **Devis L'Univers de la Rénovation**.
4. Dans la grande zone de code, **efface tout** ce qui est écrit.
5. Ouvre le fichier **apps-script/Code.gs** qu'on t'a préparé, copie tout
   son contenu, et colle-le dans la zone de code.
6. Clique sur l'icône **disquette** (ou Ctrl+S) pour enregistrer.

### Mets ta clé secrète

7. À gauche, clique sur l'icône **engrenage** (Paramètres du projet).
8. Descends jusqu'à **« Propriétés du script »**, clique sur
   **« Ajouter une propriété de script »**.
9. Écris le nom : `SECRET_KEY`
   Et comme valeur, invente une clé longue, par exemple :
   `lunivers-2026-soleil-toiture-7392` (mets la tienne, garde-la pour toi).
10. Ajoute une deuxième propriété : nom `OWNER_EMAIL`,
    valeur : `lunivers.renovation@gmail.com`
    (c'est là que tu recevras les alertes « signé » et « refusé »).
11. Clique sur **« Enregistrer les propriétés du script »**.

> ⚠️ **Important, en toute honnêteté** : cette clé protège l'envoi de
> mails. Ne l'écris **jamais** dans le fichier Code.gs si ce fichier est
> publié sur GitHub : le code public peut être lu par tout le monde, et
> la protection deviendrait très faible. Dans les Propriétés du script,
> elle reste privée, dans ton compte Google. Dans l'appli, tu la taperas
> une fois dans les Réglages, elle reste dans ton téléphone.

### Publie le programme

12. En haut à droite, clique sur **« Déployer »** puis
    **« Nouveau déploiement »**.
13. Clique sur l'icône engrenage à côté de « Sélectionner le type »,
    choisis **« Application Web »**.
14. Règle comme ceci :
    - Description : `devis`
    - Exécuter en tant que : **Moi**
    - Qui a accès : **Tout le monde**
      (c'est nécessaire pour que tes clients puissent signer sans compte
      Google ; chaque devis a son lien unique et secret, et l'envoi de
      mails exige ta clé).
15. Clique sur **« Déployer »**.
16. Google te demande d'autoriser : clique sur **« Autoriser l'accès »**,
    choisis ton compte, puis si un écran « Google n'a pas validé cette
    application » apparaît, clique sur **« Paramètres avancés »** puis
    **« Accéder à Devis L'Univers de la Rénovation (non sécurisé) »**,
    puis **« Autoriser »**. C'est normal : c'est ton propre programme.
17. Google affiche une **adresse d'application Web** qui finit par `/exec`.
    **Copie-la**, tu en as besoin à l'étape 2.

> Si tu modifies le programme plus tard, refais **Déployer > Gérer les
> déploiements > crayon > Nouvelle version > Déployer**, sinon l'ancienne
> version continue de tourner.

---

## Étape 2 — Brancher l'appli sur ton programme Google

1. Ouvre ton appli de devis.
2. Va dans **Réglages**, partie **« Envoi par mail et signature (Google) »**.
3. Colle l'adresse `/exec` copiée à l'étape 1.
4. Tape ta **clé secrète** (la même que dans les Propriétés du script).
5. Laisse la case « page de signature » vide.
6. Appuie sur **« Tester la connexion Google »**.
   Tu dois voir : **« ✅ Connexion Google OK »**.
7. Appuie sur **« Enregistrer les réglages »**.

Profites-en pour vérifier tes infos dans les Réglages : téléphone
06 10 29 52 37, e-mail, site luniversdelarenovation.fr, adresse
7 rue Jean Bertin, 39800 Poligny. Il te reste à remplir ton
**assurance décennale** et **tes prix** dans « Mes prestations ».

---

## Étape 3 — Installer l'icône sur ton iPhone

1. Ouvre le lien de ton appli dans **Safari** (pas Chrome).
2. Appuie sur le bouton **Partager** (le carré avec la flèche vers le haut).
3. Fais défiler et appuie sur **« Sur l'écran d'accueil »**.
4. Appuie sur **« Ajouter »**.
5. Ton icône (les toits bleu marine et orange de ton logo) est sur
   ton écran d'accueil. Un appui, et l'appli s'ouvre en plein écran,
   comme une vraie appli.
   Si l'icône ressemble à une capture de la page plutôt qu'aux toits,
   dis-le-moi : on corrigera.

Sur ordinateur, ouvre simplement le même lien dans ton navigateur :
la liste et le détail s'affichent côte à côte.

---

## Étape 4 — Tester tout, avec toi-même comme client

Fais ce test avant ton premier vrai client :

1. Dans **Clients**, crée un client test avec **ton propre e-mail**.
2. Appuie sur **« Envoyer la date du rendez-vous »**, choisis demain,
   envoie. Vérifie que tu reçois le mail, avec le bouton
   **« Ajouter à mon agenda »**.
3. Depuis la fiche, appuie sur **« Passer au devis »**, mets une ligne
   (par exemple nettoyage de toiture, 100 m², ton prix), enregistre.
4. Appuie sur **« Envoyer par mail »**. Tu reçois le mail avec le PDF
   et les boutons **Signer** / **Refuser**.
5. Clique sur **« Signer le devis »**, signe avec le doigt, coche
   **« Bon pour accord »**, valide.
6. Tu dois recevoir le mail **« ✅ Devis signé »**, et dans l'appli le
   devis passe en **Accepté** (bouton « Statut signature » si besoin).
7. Transforme-le en **facture** en un geste, puis marque-la payée.
   Regarde ton **Accueil** : les chiffres ont bougé.
8. Refais un deuxième devis test et clique sur **« Refuser le devis »**
   avec un motif : tu dois recevoir le mail **« ❌ Devis refusé »**.

Si tout ça marche, tu es prêt pour tes vrais clients.

---

## Bon à savoir, en toute honnêteté

- **C'est gratuit**, dans la limite de Google : **100 destinataires par
  jour** avec un compte Gmail gratuit. Largement assez pour des devis.
- La signature est une **signature simple** : nom, date, heure,
  « Bon pour accord », dessin de la signature, et empreinte du PDF.
  Ce n'est pas une signature certifiée type Yousign. C'est ce que font
  la plupart des artisans, et l'attestation signée est rangée dans ton
  Google Drive, dossier « Devis LUnivers de la Rénovation ».
- **Tes données sont dans ton téléphone.** Si tu changes de téléphone,
  exporte une sauvegarde dans Réglages > Sauvegarde, et importe-la sur
  le nouveau. Rien n'est effacé à l'import, les fiches sont fusionnées.
  Fais une sauvegarde de temps en temps, par exemple chaque mois.
- Si le programme Google n'est pas encore configuré, l'appli ne te
  laisse pas bloqué : elle te propose de **partager le PDF** et d'ouvrir
  le mail avec le texte prêt. Seul le retour automatique du statut
  signé/refusé a besoin du programme Google.
- Le lien de signature de chaque devis est **unique et secret**.
  Ne le publie pas : qui a le lien peut signer ou refuser ce devis-là,
  et seulement celui-là.
