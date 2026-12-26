# Halo

[English](README.md) · **Français**

Annotation d'écran open source pour Windows : dessiner, pointer, mettre en surbrillance et
agrandir par-dessus n'importe quelle application, diapositive ou appel vidéo. Projet original
(code, nom et visuels indépendants de tout logiciel existant), construit avec [Tauri 2](https://tauri.app).

## Fonctionnalités
**Guider le regard** (même quand les clics traversent l'overlay)
- Pointeur laser avec traînée qui s'efface
- Spotlight (assombrit l'écran autour du curseur) et loupe
- Halo autour du curseur et ondes au clic (option)

**Annoter**
- Stylo (sensible à la pression du stylet), surligneur, flèche, rectangle
- Texte et étapes numérotées (①②③)
- Pixelisation d'une zone pour masquer une information sensible
- Traits éphémères, tableau blanc / noir
- Capture annotée : enregistrée dans *Images\Halo* et copiée dans le presse-papiers

**Confort**
- Icône de zone de notification avec menu complet, raccourcis globaux personnalisables
- Multi-écrans, démarrage automatique avec Windows (option)
- Fenêtre « À propos » (version, date de compilation, auteur)
- Interface en anglais (par défaut) ou en français, au choix dans les réglages

## Installation
Windows 10/11, 64 bits. Aucun droit administrateur nécessaire.

| Option | Description |
|---|---|
| `Halo_<version>_x64-setup.exe` | Installeur par utilisateur (pas de demande UAC) |
| `Halo_<version>_x64_portable.zip` | Décompresser et lancer `Halo.exe`, rien à installer |

Vérifiez les téléchargements avec `SHA256SUMS.txt`. Si Windows SmartScreen signale un fichier non
signé : *Informations complémentaires → Exécuter quand même*.

## Démarrage rapide
Appuyez sur **Ctrl + Maj + Espace** pour dessiner, **Échap** pour terminer. Le reste est dans le
[guide utilisateur](docs/GUIDE_UTILISATEUR.md).

| Action | Raccourci par défaut |
|---|---|
| Activer / désactiver le dessin | `Ctrl+Maj+Espace` |
| Laser / Spotlight / Loupe | `Ctrl+Maj+L` / `S` / `M` |
| Tableau blanc / noir | `Ctrl+Maj+W` |
| Capture annotée | `Ctrl+Maj+P` |
| Quitter | `Ctrl+Maj+Q` |

## Documentation
- [Guide utilisateur](docs/GUIDE_UTILISATEUR.md) · [User guide](docs/USER_GUIDE.md)
- [Compilation et distribution](docs/COMPILATION.md) · [Build & packaging](docs/BUILD.md)
- PDF : [Français](docs/pdf/Halo_Documentation_FR.pdf) · [English](docs/pdf/Halo_Documentation_EN.pdf)

## Compiler depuis les sources
```powershell
npm install
npm run tauri icon app-icon.png   # une seule fois
npm run dev
```
Prérequis et distribution : voir [docs/COMPILATION.md](docs/COMPILATION.md).

## Politique de signature de code
Halo a postulé au programme open source de la SignPath Foundation ; les versions ne sont pas signées tant que la
candidature n'est pas acceptée. Voir la [politique de signature et la confidentialité](CODE_SIGNING_POLICY.md) (en anglais).

## Auteur et licence
Créé par **Sébastien Roux**. Distribué sous [licence MIT](LICENSE).
