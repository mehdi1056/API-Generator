# API Key Generator

Application de bureau (Electron) pour générer des clés API façon **OpenRouter** :

1. Sélectionne un **modèle IA** parmi 10 (OpenAI, Anthropic, Google, Meta, Mistral, Cohere).
2. Choisis la **durée de validité** de la clé : **Jamais**, **1 mois**, **1 an**, **2 ans**.
3. (Optionnel) Donne un **nom** à la clé.
4. Clique sur **Générer la clé API** → une clé unique est créée (`sk-aig-v1-…`).

Les clés générées sont sauvegardées localement (historique avec copie/suppression et statut d'expiration).

## Modèles disponibles
GPT-4o, GPT-4o mini, Claude 3.5 Sonnet, Claude 3 Opus, Gemini 1.5 Pro, Gemini 1.5 Flash, Llama 3.1 70B, Mistral Large, Mixtral 8x7B, Command R+.

## Développement
```bash
npm install
npm start
```

## Build de l'exécutable Windows (.exe)
```bash
npm run dist:win        # installateur NSIS + portable (x64)
npm run dist:portable   # uniquement le .exe portable
```
Les artefacts sont produits dans le dossier `release/`.

> Stockage local des clés : `%APPDATA%/API Key Generator/api-keys.json` sous Windows.
