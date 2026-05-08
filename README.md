# Esport Calendar

Extension Chrome/Brave pour gérer son calendrier de matchs et tournois esport.  
Projet réalisé dans le cadre du cours **Micro Frontend — EFREI Paris**.

---

## Fonctionnalités

- 📅 Calendrier interactif (vue Jour / Semaine / Mois)
- ➕ Ajout, modification, suppression de matchs
- 🖱️ Drag & drop et redimensionnement des événements
- 🔔 Notifications au démarrage d'un match
- 🤖 Import IA depuis une URL ou une image de planning
- 🎨 Couleurs et logos personnalisables par jeu et par équipe
- 📤 Export iCal (.ics) compatible Google Calendar / Outlook
- 🗑️ Nettoyage automatique des matchs de plus de 7 jours

---

## Stack technique

| Élément | Technologie |
|---------|-------------|
| Extension | Chrome Manifest V3 |
| Framework frontend | **React** + Vite |
| Calendrier | FullCalendar |
| WebComponent | `<match-card>` (natif, sans framework) |
| IA locale | Ollama (llama3.2 + llava) |
| IA cloud | Claude API (Anthropic) |

---

## Installation et build

### Prérequis

- [Node.js](https://nodejs.org/) ≥ 18
- [npm](https://www.npmjs.com/)

### Étapes

```bash
# 1. Aller dans le dossier du projet
cd esport-calendar

# 2. Installer les dépendances
npm install

# 3. Builder l'extension
npm run build
```

Le dossier `dist/` est généré — c'est lui qu'on charge dans le navigateur.

---

## Charger l'extension dans Brave / Chrome

1. Ouvre `brave://extensions` (ou `chrome://extensions`)
2. Active le **mode développeur** (toggle en haut à droite)
3. Clique sur **Charger l'extension non empaquetée**
4. Sélectionne le dossier `dist/`
5. L'extension apparaît dans la barre d'outils

> ⚠️ À chaque `npm run build`, clique sur le bouton 🔄 de l'extension dans `brave://extensions` pour recharger.

---

## Utiliser l'import IA

L'extension propose deux providers IA. Configure-le via le bouton **⚙** dans le header.

---

### Option 1 — Ollama (gratuit, local)

Ollama fait tourner un modèle IA directement sur ta machine, sans connexion internet.

#### Installation

1. Télécharge [Ollama](https://ollama.com/download)
2. Installe les modèles nécessaires :

```bash
# Modèle texte (analyse d'URL)
ollama pull llama3.2

# Modèle vision (analyse d'image)
ollama pull llava
```

3. Autorise l'accès depuis l'extension — ajoute cette variable d'environnement système :

```
OLLAMA_ORIGINS=*
```

Puis redémarre Ollama.

**Avantages :** 100% gratuit, fonctionne hors ligne, données privées.  
**Limites :** Moins précis sur les images complexes, nécessite un bon CPU/GPU.

---

### Option 2 — Claude API (Anthropic) — ⚠️ Payant

Claude API offre de bien meilleures performances, surtout pour la **lecture d'images de planning esport**.

#### Configuration

1. Crée un compte sur [console.anthropic.com](https://console.anthropic.com)
2. Génère une clé API dans **Settings → API Keys**
3. Dans l'extension : **⚙ Paramètres → Claude API** → colle ta clé

#### Tarifs (mai 2025)

| Modèle | Usage recommandé | Prix indicatif / analyse |
|--------|-----------------|--------------------------|
| **Haiku** | Rapide, économique | ~**0,001 $** par image |
| **Sonnet** | Précis, recommandé pour les images | ~**0,006 $** par image |

> 💡 Pour 100 analyses d'images avec Haiku : ~0,10 $. Pour Sonnet : ~0,60 $.  
> Anthropic offre généralement **5 $ de crédits gratuits** à l'inscription.

**Avantages :** Très précis, reconnaît les logos de jeux, lit les plannings complexes.  
**Limites :** Payant, nécessite une connexion internet.

---

## Structure du projet

```
esport-calendar/
├── public/
│   ├── manifest.json        # Manifest V3
│   ├── background.js        # (source) Service worker
│   └── icons/
├── src/
│   ├── App.jsx              # Composant racine
│   ├── main.jsx             # Point d'entrée React
│   ├── index.css            # Styles globaux
│   ├── components/
│   │   ├── CalendarView.jsx # Calendrier FullCalendar
│   │   ├── MatchForm.jsx    # Formulaire ajout/édition
│   │   ├── MatchDetail.jsx  # Détail d'un match
│   │   ├── MatchCard.js     # WebComponent <match-card>
│   │   ├── AIImport.jsx     # Import IA (Ollama / Claude)
│   │   └── SettingsModal.jsx# Paramètres IA
│   └── lib/
│       ├── storage.js       # Abstraction Chrome Storage
│       ├── notifications.js # Notifications Chrome
│       ├── ollama.js        # Client Ollama local
│       ├── claude.js        # Client Claude API
│       └── ical.js          # Export iCal
├── vite.config.js
└── package.json
```
