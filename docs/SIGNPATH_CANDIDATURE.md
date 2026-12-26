# Candidature SignPath Foundation : guide pas à pas

Objectif : obtenir une signature de code gratuite pour Halo. Le certificat appartient à SignPath Foundation :
l'éditeur affiché par Windows sera « SignPath Foundation », pas ton nom.

## 1. À savoir avant de postuler
- L'acceptation est **discrétionnaire**. Des projets récents, sans signe de notoriété (étoiles, forks, contributeurs,
  articles), ont été refusés. Postuler ne coûte rien, mais mieux vaut d'abord publier le dépôt et laisser le projet vivre un peu.
- Conditions principales : licence open source reconnue par l'OSI, aucun composant propriétaire, projet maintenu et
  **déjà publié**, documentation, authentification multifacteur (MFA) pour tous ceux qui ont accès au dépôt ou à la signature,
  **approbation manuelle de chaque version signée**, build vérifiable, et une section « Code signing policy » dans le README.
- Les outils de sécurité « white hat » ne peuvent pas être signés avec ce certificat (Halo n'en est pas un).

## 2. Checklist
| Point | État |
|---|---|
| Licence MIT | ✅ fait (`LICENSE`) |
| Aucun composant propriétaire | ✅ (dépendances open source uniquement) |
| Documentation FR/EN | ✅ fait (`README*.md`, `docs/`) |
| Politique de signature + confidentialité | ✅ fichier `CODE_SIGNING_POLICY.md` : **remplace `<github-username>`** |
| Désinstallation, pas de modification système cachée | ✅ installeur par utilisateur, démarrage auto désactivé par défaut |
| Build sur serveurs GitHub | ✅ workflow `.github/workflows/release.yml` |
| Dépôt GitHub **public** | ⬜ à faire |
| MFA activée sur ton compte GitHub | ⬜ à faire (Settings → Password and authentication) |
| Au moins une version publiée (non signée) | ⬜ à faire : tag `v0.3.0` |
| README mentionnant la politique de signature | ✅ section ajoutée |

## 3. Étapes
1. **Crée le dépôt public** `halo` sur GitHub, active la MFA, puis pousse le projet :
   ```
   git init
   git add .
   git commit -m "Halo 0.3.0"
   git branch -M main
   git remote add origin https://github.com/<github-username>/halo.git
   git push -u origin main
   ```
2. **Remplace `<github-username>`** dans `CODE_SIGNING_POLICY.md`, puis recommite et repousse.
3. **Publie une première version non signée** (la candidature demande un projet déjà publié) :
   ```
   git tag v0.3.0
   git push origin v0.3.0
   ```
   GitHub Actions construit l'installeur, le portable et `SHA256SUMS.txt`, et crée la page *Releases*.
4. **Dépose la candidature** sur https://signpath.org/apply en t'aidant du brouillon ci-dessous.
5. **Attends la réponse.** Elle peut prendre du temps et peut être négative.

## 4. Brouillon de réponses (à adapter au formulaire)
- **Project name** : Halo
- **Short description** : Halo is an open-source screen annotation tool for Windows. It overlays a transparent layer on any
  application so you can draw, use a laser pointer, spotlight an area, magnify, add text and numbered steps, hide sensitive
  zones, and take annotated screenshots. Built with Tauri 2 (Rust + HTML/JS).
- **Repository / homepage** : https://github.com/<github-username>/halo
- **License** : MIT (OSI-approved, no dual licensing)
- **Binaries to sign** : Windows NSIS installer (per-user, no admin rights) and the portable `halo.exe`
- **Build system** : GitHub Actions on GitHub-hosted runners, triggered by version tags; unsigned artifacts are uploaded as
  workflow artifacts and submitted through the SignPath GitHub trusted build integration
- **Team / roles** : solo maintainer: Sébastien Roux (author, committer, reviewer and approver). MFA on GitHub and SignPath
- **Why signing is needed** : unsigned binaries trigger Windows SmartScreen warnings and are sometimes flagged by antivirus
  software, which discourages installation. A verifiable publisher signature protects users and the project
- **Privacy** : no telemetry, no data collection, no network requests by the app (see `CODE_SIGNING_POLICY.md`)
- **Proprietary components** : none
- **Release approval** : every signing request is manually approved by the maintainer after checking the source revision

## 5. Après l'acceptation
1. Dans SignPath, note l'*organization ID*, le *slug* du projet et celui de la *signing policy*, et crée un **API token**.
2. Dans le dépôt GitHub : *Settings → Secrets and variables → Actions*.
   - Secret : `SIGNPATH_API_TOKEN`
   - Variables : `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG`, `SIGNPATH_SIGNING_POLICY_SLUG`, et `SIGNPATH_ENABLED` = `true`
3. Dans SignPath, associe le dépôt GitHub comme *trusted build system* et importe l'artifact configuration
   `.signpath/artifact-configurations/default.xml`.
4. Vérifie dans la documentation SignPath (https://docs.signpath.io/trusted-build-systems/github) la version et les paramètres
   exacts de l'action dans `release.yml`.
5. Remplace le texte de statut de `CODE_SIGNING_POLICY.md` et des README par la mention officielle :
   *Free code signing provided by SignPath.io, certificate by SignPath Foundation*.
6. Pousse un nouveau tag, **approuve la demande de signature** dans SignPath, puis vérifie :
   `signtool verify /pa /all /v Halo_<version>_x64-setup.exe`.

Limite connue : l'installeur signé contient encore un `halo.exe` interne non signé (seuls l'installeur et le `halo.exe` portable
sont signés). Signer aussi le binaire interne demanderait un build en deux étapes.

## 6. Plan B si la candidature est refusée
- **Certum « Open Source Code Signing »** : à partir d'environ 49 €/an en version cloud, délivré à un particulier ; l'éditeur
  affiché est « Open Source Developer, ton nom ». Pratique en France, sans société.
- **Certificat IV de SSL.com**, environ 129 $/an plus le service de signature cloud.
- **Microsoft Store** : il signe lui-même les paquets MSIX.

Même signé, SmartScreen peut afficher un avertissement quelque temps, le temps que la réputation se construise.
