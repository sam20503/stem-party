# Blind Test Stem Party (猜歌派對)

[繁體中文](README.md) | [简体中文](README.zh-CN.md) | [English](README.en.md) | [日本語](README.ja.md) | **Français** | [Español](README.es.md)

Un blind test pour vos soirées. Une IA sépare une chanson en quatre pistes : **🥁 batterie, 🎸 basse, 🎹 accompagnement, 🎤 voix**. L'animateur les ajoute une par une, et c'est à qui trouvera le titre en premier. Il donne les points, et la partie se termine par une remise des prix.

- Cherchez une chanson par son titre (extraits iTunes de 30 secondes), ou importez vos propres fichiers audio pour jouer des chansons entières
- La séparation tourne entièrement sur votre ordinateur : pas de cloud, rien à payer, et votre audio n'est envoyé nulle part
- Tableau des scores, retour sur les chansons précédentes, podium (1re, 2e et 3e places plus des prix spéciaux) et affichage vertical pour téléphone
- Interface en 6 langues : 繁體中文, 简体中文, English, 日本語, Français, Español (menu en haut à droite)

| Choisir | Deviner |
|---|---|
| ![Choisir](docs/home.en.png) | ![Deviner](docs/stage.en.png) |
| **Réponse** | **Podium** |
| ![Réponse](docs/reveal.en.png) | ![Podium](docs/awards.en.png) |

<sub>Captures de l'interface en anglais. Les pochettes d'album sont masquées.</sub>

## La démo en ligne est volontairement différente de ce dépôt

Pour essayer sans rien installer, allez d'abord sur **https://party.runningmumu.com**. C'est une démo que l'auteur fait tourner sur son propre ordinateur, et elle **diffère volontairement** du code d'ici :

| | Version GitHub (à installer soi-même) | Démo en ligne |
|---|---|---|
| Chansons | Extraits iTunes de 30 s + vos propres fichiers audio | Extraits iTunes de 30 s uniquement |
| Supprimer des chansons / vider la bibliothèque | Oui | Non |
| Bibliothèque | Rien qu'à vous | Partagée par tous les visiteurs : vous verrez les chansons ajoutées par d'autres |
| Disponibilité | À tout moment | Seulement quand l'ordinateur de l'auteur est allumé ; elle peut disparaître à tout moment |

L'import est désactivé pour que des inconnus ne puissent pas déposer d'audio protégé par le droit d'auteur ; la suppression l'est pour que personne ne vide la bibliothèque commune. Le code de la démo ne se trouve pas dans ce dépôt. Pour des chansons entières et votre propre bibliothèque, installez l'outil comme décrit ci-dessous.

## Prérequis

La séparation utilise le modèle d'IA open source [Demucs](https://github.com/facebookresearch/demucs) (htdemucs). Il **tourne sur votre propre ordinateur** et n'appelle aucun service d'IA dans le cloud.

- Installez d'abord **Python 3.10 ou plus** et **ffmpeg**
  - macOS : `brew install python ffmpeg` (`brew install uv` est aussi conseillé pour une installation plus rapide)
  - Windows : `winget install Python.Python.3.12` et `winget install ffmpeg`
  - Linux : installez `python3`, `python3-venv` et `ffmpeg` avec votre gestionnaire de paquets
- Le premier lancement télécharge environ **1 Go** d'environnement et de modèles (PyTorch + Demucs). Ensuite, plus rien à télécharger.
- Vitesse de séparation :
  - **Puce Apple (série M) ou carte NVIDIA** : environ **10 à 30 secondes** par chanson
  - **Processeur seul** : plus lent. La vitesse sur CPU n'a pas été mesurée ; « 1 à 3 minutes par chanson » est une estimation.
  - Le programme choisit tout seul, il n'y a rien à régler.

## Lancement

- **macOS** : double-cliquez sur `start.command` dans le Finder. Si macOS le bloque la première fois, clic droit → « Ouvrir ».
- **Windows** : double-cliquez sur `start.bat`.
- **Linux** : lancez `./start.command` dans un terminal.

Le navigateur s'ouvre sur http://127.0.0.1:8765/. Laissez la fenêtre du terminal ouverte : la fermer arrête le serveur. Le serveur n'accepte que les connexions de cet ordinateur ; les autres appareils du réseau ne peuvent pas s'y connecter.

## Pas à l'aise avec l'installation ? Laissez faire une IA

Si vous utilisez un assistant IA capable de piloter votre ordinateur (Claude Code, Codex, Cursor…), collez-lui ce bloc en entier :

```text
Installe et lance « Stem Party (猜歌派對) » sur cet ordinateur : https://github.com/sam20503/stem-party

1. Détecte mon système (macOS / Windows / Linux) et explique-moi simplement ce que tu vas faire.
2. Vérifie que git, Python 3.10+ et ffmpeg sont installés. S'il manque quelque chose, dis-moi quoi installer et comment,
   et n'installe qu'avec mon accord (Homebrew sur macOS, winget sur Windows, le gestionnaire de paquets sur Linux).
3. Clone le dépôt dans un dossier stem-party à l'intérieur de mon dossier Documents.
4. Lance-le : ./start.command sur macOS/Linux, start.bat sur Windows.
   Le premier lancement télécharge environ 1 Go d'environnement et de modèles d'IA : fais-le en arrière-plan et dis-moi à peu près combien de temps attendre.
5. Quand le serveur tourne, ouvre http://127.0.0.1:8765/ et explique-moi comment le relancer moi-même la prochaine fois
   (quel fichier double-cliquer, et que la fenêtre du terminal doit rester ouverte).
6. En cas d'erreur, lis le message et essaie d'abord de corriger toi-même ; sinon, dis-moi simplement où ça bloque.
N'envoie aucun fichier audio de mon ordinateur, et ne modifie rien en dehors de ce dossier (sauf pour installer les logiciels nécessaires).
```

## Comment jouer

L'écran d'accueil vous guide en trois étapes :

1. **Choisir**
   - **Chercher** : tapez un titre ou un artiste → ▶ pour écouter → « ＋ Ajouter ». Le jeu utilise l'**extrait iTunes de 30 secondes** (souvent le refrain). La boutique iTunes suit la langue de l'interface (Français = France, English = États-Unis, 日本語 = Japon, Español = Espagne, 繁中 = Taïwan, 简中 = Chine). Seul votre texte de recherche est envoyé à iTunes. Les chansons déjà ajoutées n'apparaissent plus dans les résultats.
   - **Importer** : pour jouer des chansons entières, glissez vos fichiers audio (60 secondes par manche). Le titre et l'artiste viennent des tags du fichier, ou sinon de son nom (`Artiste - Titre.mp3`).
   - Survolez une carte pour voir ses outils : ▶ écouter, ✏️ renommer, ⏱ changer le début, 🔤 chercher le titre chinois, 🗑 supprimer.
   - « Plus d'outils » : retrouver d'un coup le titre chinois des chansons chinoises nommées en anglais (via l'iTunes Store de Taïwan, en comparant la durée), tout remettre en « non joué », vider la bibliothèque.
2. **Joueurs** : tapez un prénom puis Entrée. Pas de points ? Passez l'étape.
3. **Jouer** : on commence avec la batterie seule → personne ne trouve ? « ➕ Ajouter une piste » → cliquez sur le nom de qui a trouvé (+1) → « 🎉 Révéler » → « Suivante ».
   « ❓ Règles » (en haut à droite) ouvre l'antisèche de l'animateur. Cliquez sur une piste en cours à gauche pour couper uniquement celle-là.

| Touche | Action |
|---|---|
| → / ← | Ajouter / retirer une piste (après la réponse, on peut revenir en arrière piste par piste) |
| Entrée | Révéler ; carte réponse ouverte = chanson suivante |
| 1–9 | Le joueur N a trouvé (rappuyer pour annuler) |
| N / B | Chanson suivante / précédente |
| Espace | Pause / reprise |
| G | Podium |
| R | Reprendre l'extrait au début |
| F | Plein écran |
| Échap | Fermer la carte réponse / revenir au menu |
| ? | Antisèche de l'animateur |

**Points** : chaque manche note qui a trouvé et à quelle piste. Le classement se fait au nombre de bonnes réponses ; à égalité, le plus rapide en moyenne passe devant. Prix spéciaux : Oreille d'or (le plus de chansons trouvées avec la batterie seule), La plus dure, Tout le monde chante. Les scores sont gardés dans le navigateur et survivent à un rechargement.

## Répondre sur mobile

Les joueurs peuvent répondre sur leur propre téléphone et marquer automatiquement : l'animateur n'a plus besoin de toucher les noms.

1. Lancez avec `--lan` : `./start.command --lan` sur macOS/Linux, `start.bat --lan` sous Windows. Les téléphones et l'ordinateur doivent être sur le même Wi-Fi.
2. À l'étape 2 (Ajouter des joueurs), appuyez sur « Ouvrir un salon ». Un QR code et un code de 4 caractères s'affichent. Pendant la partie, le bouton « 📱 code » en haut à droite affiche le QR code en grand.
3. Les joueurs le scannent, saisissent un prénom et rejoignent ; ils apparaissent automatiquement dans la liste.
4. À chaque chanson, les téléphones affichent quelques titres (le bon et d'autres chansons de votre liste). Un appui indique tout de suite si c'est juste. Les bonnes réponses marquent automatiquement, avec le numéro de piste du moment ; une erreur bloque la chanson pour ce joueur. L'animateur peut toujours toucher les noms pour ajouter ou retirer des points.

- Les choix viennent de votre liste : il faut au moins 2 chansons pour qu'ils apparaissent.
- Avec `--lan`, tout le monde sur le même réseau peut accéder à l'outil (y compris l'import et la suppression). Utilisez-le seulement chez vous ou sur un réseau de confiance.
- Les salons n'existent qu'en mémoire ; après un redémarrage du serveur, ouvrez-en un nouveau. Aucun compte ni service cloud.

## Partager la carte des résultats

À la fin de la remise des prix, appuyez sur « 📸 Partager la carte des résultats » pour créer une image verticale 1080×1920 (format story Instagram) avec les meilleurs joueurs et leurs scores.
Sur téléphone, le menu de partage s'ouvre directement ; sur ordinateur, un PNG est téléchargé.

## Pourquoi pas Spotify ou Apple Music ?

Les deux services ne jouent les chansons entières que dans leurs lecteurs officiels, protégés par DRM : une page web ne peut pas récupérer l'audio brut, donc impossible de séparer les pistes. Spotify ne donne plus de liens d'extraits aux nouvelles applications depuis fin 2024. Seuls les extraits iTunes de 30 secondes et vos propres fichiers peuvent être séparés.

## Fichiers

- `server.py` : serveur local (127.0.0.1 uniquement ; `--lan` laisse les téléphones du réseau se connecter) et file de séparation
- `web/index.html` : accueil en trois étapes, scène de jeu et podium (aucune dépendance front-end)
- `web/i18n.js` : les six langues de l'interface. Ajoutez `?lang=fr` (ou `en`, `ja`, `es`, `zh-TW`, `zh-CN`) à l'adresse pour en choisir une
- `rooms.py` : les salons pour répondre sur mobile (en mémoire)
- `web/play.html` : la page des joueurs sur téléphone
- `web/room.js`, `web/qr.js`, `web/card.js`, `web/i18n-room.js` : salon et QR code côté animateur, carte des résultats, et les six langues de ces deux fonctions
- `docs/` : captures d'écran de ce README
- `start.command` / `start.bat` / `requirements.txt` : lancement et installation
- `demo/` : scripts de captures et de vidéo de démonstration (facultatif ; nécessite Node.js et le Chromium de Playwright)
- `songs/` : créé au lancement. Contient vos fichiers audio et les pistes séparées ; **hors du contrôle de version**

## Avertissement

> Cette traduction est fournie pour information. En cas de divergence, la [version anglaise](README.en.md) fait foi.

- Ce projet est destiné à un divertissement **personnel, privé et non commercial**. Il est fourni « en l'état », sans aucune garantie expresse ou implicite. L'auteur décline toute responsabilité pour les dommages ou litiges liés à son utilisation.
- Ce projet **ne contient aucune musique**. Les droits sur les chansons que vous importez ou téléchargez, sur les pistes séparées et sur les captures ou vidéos que vous enregistrez appartiennent à leurs ayants droit. C'est à vous seul de vérifier que vous avez le droit de les utiliser.
- Les pistes séparées sont des œuvres dérivées des enregistrements originaux. Les utiliser lors d'une soirée privée vous regarde, mais **ne les diffusez pas, ne les mettez pas en ligne, ne les diffusez pas en direct et ne les utilisez pas à des fins commerciales**.
- La recherche utilise l'API publique iTunes Search d'Apple. Selon les conditions d'Apple, les extraits sont réservés à un usage promotionnel. Respectez les [conditions d'Apple](https://performance-partners.apple.com/search-api) et la limite d'environ 20 requêtes par minute.
- Ce projet n'est **ni affilié, ni approuvé, ni sponsorisé** par Apple, Spotify, Meta (développeur de Demucs) ou un label ou artiste. Les marques citées appartiennent à leurs propriétaires.

## Droits d'auteur et licence

Copyright © 2026 sam20503

Le code est publié sous [licence MIT](LICENSE) : vous pouvez l'utiliser, le modifier, le redistribuer et l'exploiter commercialement, à condition de conserver la mention de copyright et le texte de la licence. La licence MIT couvre uniquement le code de ce projet, pas la musique.

Logiciels tiers, chacun sous sa propre licence (téléchargés à l'installation, non inclus dans ce dépôt) :

- [Demucs](https://github.com/facebookresearch/demucs) : licence MIT (y compris le modèle pré-entraîné htdemucs)
- [PyTorch](https://pytorch.org/) : licence de type BSD
- [NumPy](https://numpy.org/) et [soundfile](https://github.com/bastibe/python-soundfile) : licence BSD
- [FFmpeg](https://ffmpeg.org/) : LGPL / GPL (installé par l'utilisateur)
