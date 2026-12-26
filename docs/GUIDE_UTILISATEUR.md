# Halo : guide utilisateur

[English version](USER_GUIDE.md)

> L'interface est en **anglais par défaut**. Pour passer en français : réglages (roue dentée) → *Language* → *Français*. Ce guide décrit l'interface en français.

## 1. Principe
Halo place un calque transparent plein écran au-dessus de vos applications. Il a deux états :

- **Mode dessin** : le calque capte la souris et le clavier, la barre d'outils apparaît.
- **Mode traversant** (par défaut) : les clics passent à l'application dessous. Vos annotations
  restent visibles, et les effets de pointage (laser, spotlight, loupe, halo) continuent de suivre le curseur.

L'icône de Halo se trouve dans la zone de notification (à côté de l'horloge) : clic droit pour le menu.

## 2. Démarrage
1. Lancez Halo (installeur ou version portable).
2. Appuyez sur `Ctrl+Maj+Espace` : la barre d'outils s'affiche en bas de l'écran.
3. Dessinez. Appuyez sur `Échap` (ou le bouton ✓) pour revenir au mode traversant.
4. `Ctrl+Maj+Q` quitte Halo.

## 3. Raccourcis
### Globaux (fonctionnent partout, personnalisables)
| Action | Par défaut |
|---|---|
| Activer / désactiver le dessin | `Ctrl+Maj+Espace` |
| Pointeur laser | `Ctrl+Maj+L` |
| Spotlight | `Ctrl+Maj+S` |
| Loupe | `Ctrl+Maj+M` |
| Tableau blanc / noir | `Ctrl+Maj+W` |
| Capture annotée | `Ctrl+Maj+P` |
| Quitter | `Ctrl+Maj+Q` |

Laser, spotlight et loupe sont des **bascules** : le même raccourci les désactive et revient au dernier outil de dessin.

### En mode dessin
| Touche | Effet |
|---|---|
| `1` à `0` | Stylo, surligneur, flèche, rectangle, texte, étape, masquage, spotlight, laser, loupe |
| `Ctrl+Z` | Annuler |
| `Suppr` ou `Retour arrière` | Tout effacer |
| `Échap` | Fermer le panneau ouvert, sinon terminer le dessin |
| Molette | Taille du spotlight, zoom de la loupe |

## 4. Les outils
| Outil | Utilisation |
|---|---|
| **Stylo** | Tracé libre. Avec un stylet, l'épaisseur suit la pression. |
| **Surligneur** | Large trait translucide. |
| **Flèche / Rectangle** | Cliquer-glisser. |
| **Texte** | Cliquer, taper, `Entrée` pour valider (`Échap` annule). |
| **Étape numérotée** | Un clic place ①, ②, ③… dans l'ordre. |
| **Masquage** | Cliquer-glisser sur une zone : elle est pixelisée (image figée de l'écran). |
| **Spotlight** | Assombrit l'écran autour du curseur. |
| **Laser** | Point lumineux avec traînée qui disparaît. |
| **Loupe** | Zoom autour du curseur (image figée à l'activation). |

Barre d'outils, deuxième rangée : **5 couleurs**, **épaisseur** (3 niveaux), **traits éphémères**
(sablier), annuler, tout effacer, **tableau blanc/noir**, **capture**, **réglages**, terminer.

## 5. Capture annotée
`Ctrl+Maj+P` (ou l'appareil photo) enregistre l'écran avec vos annotations dans
`Images\Halo\halo-AAAAMMJJ-HHMMSS.png` **et** le copie dans le presse-papiers (prêt à coller).
Pendant une fraction de seconde, le calque est masqué pour photographier l'écran nu.

## 6. Tableau blanc / noir
`Ctrl+Maj+W` remplace l'écran par un fond uni (blanc, puis noir, puis retour à l'écran).
Quand vous quittez le mode dessin, le fond disparaît et **ce qui a été dessiné dessus est abandonné**.
Faites une capture avant si vous voulez le conserver.

## 7. Réglages
Roue dentée de la barre d'outils, ou menu de la zone de notification → *Réglages…*

- **Raccourcis globaux** : cliquez sur un raccourci, puis tapez la nouvelle combinaison (au moins Ctrl, Alt ou Maj + une lettre, un chiffre ou F1–F12).
- **Taille du spotlight**, **zoom de la loupe**, **durée des traits éphémères** (3, 5, 8 ou 15 s).
- **Halo et ondes au clic** autour du curseur.
- **Démarrage automatique** avec Windows.
- **Langue** : English (par défaut) ou Français. Le changement est immédiat, y compris pour le menu de la zone de notification.
- **Écran annoté** (si plusieurs écrans). Changer d'écran efface les annotations.
- **À propos de Halo** : version, date de compilation, auteur, licence.

Les réglages sont conservés dans `%LOCALAPPDATA%\org.halo.app`.

## 8. Menu de la zone de notification
Dessiner · Pointeur laser · Spotlight · Loupe · Tableau blanc/noir · Capture annotée · Écran suivant · Réglages… · À propos de Halo · Quitter.

## 9. Installation et désinstallation
- **Installeur** : s'installe pour l'utilisateur courant, sans droits administrateur. Désinstallation par *Paramètres → Applications*.
- **Portable** : décompressez le zip où vous voulez ; pour supprimer, fermez Halo et supprimez le dossier (et `%LOCALAPPDATA%\org.halo.app` pour les réglages).

## 10. Dépannage
| Problème | Piste |
|---|---|
| « Raccourci indisponible » | Une autre application utilise déjà cette combinaison : choisissez-en une autre dans les réglages. |
| Windows affiche « Windows a protégé votre ordinateur » | Fichier non signé : *Informations complémentaires → Exécuter quand même*. |
| Laser / spotlight / halo ne suivent pas le curseur | Le suivi global de la souris a pu échouer ; relancez Halo. Les effets restent fonctionnels en mode dessin. |
| Loupe ou masquage : image périmée | Ces outils utilisent une image figée : sélectionnez l'outil à nouveau pour la rafraîchir. |
| Le calque couvre le mauvais écran | Menu de la zone de notification → *Écran suivant*, ou réglages → *Écran annoté*. |
| La capture échoue | Réessayez ; vérifiez que le dossier *Images* est accessible en écriture. |
| Le démarrage automatique est refusé | Windows → Paramètres → Applications → Démarrage : autorisez Halo. |

## 11. Limites connues
- Windows 10/11 uniquement pour l'instant.
- Loupe et masquage reposent sur une image figée de l'écran.
- L'interface est disponible en anglais et en français uniquement.

## 12. À propos
Halo est créé par **Sébastien Roux**, sous licence MIT.
