# Version courte : 8 minutes, démonstration comprise

D'après les échanges de la promo, la soutenance tiendrait en 8 minutes en tout : quelques diapositives, puis surtout la démonstration. Cette version suit ce format. La version complète reste prête si l'enseignant demande l'exposé sur support.

Support projeté : [presentation_courte.pdf](presentation_courte.pdf), six diapositives tirées de la version complète. Déroulé : trois diapositives, la diapositive 4 « Place à la démo » reste affichée pendant qu'on bascule, les deux démonstrations, puis les diapositives 5 et 6 pour le résultat et la conclusion. Le contenu dure 7 min 20, ce qui laisse 40 s de marge pour passer d'une fenêtre à l'autre.

Avant de passer :
- **une seule machine projette, celle de Nassim**, qui fait tourner le volet B. Le PDF de la présentation courte et le site du volet A s'ouvrent aussi sur elle ;
- le site du volet A est déjà ouvert dans un onglet : https://lindaboukhit.github.io/TeamAI/ ;
- l'interface du volet B (Vigie) est lancée, réglée sur « 1 agent » et « adapté », et le modèle a été chargé par une analyse à blanc ;
- les vidéos de secours des deux démonstrations sont prêtes à être lancées : `volet_A.mp4` et `demo_B_secours_oral.mp4` (50 s, vrai passage en 1 agent adapté, attente accélérée et signalée à l'écran). Ne jamais montrer une vidéo tournée en mode factice.
- la vidéo de présentation d'une minute (`TeamAI_presentation_1min.mp4`, 1 min 13, sous-titrée) est téléchargée sur la même machine, pour la fin si le temps le permet : https://github.com/LindaBOUKHIT/TeamAI/releases/download/v1.0/TeamAI_presentation_1min.mp4

| Étape | Sujet | Qui | Durée |
|---|---|---|---|
| Diapo 1 | Un bloc HDFS qui casse | Linda | 40 s |
| Diapo 2 | Architecture A | Bachar | 30 s |
| Diapo 3 | Architecture B | Linda | 40 s |
| Démo A | Le site de détection | Bachar | 110 s |
| Démo B | L'explication en local | Nassim | 140 s |
| Diapo 5 | Ce que vaut l'explication | Alain | 45 s |
| Diapo 6 | Conclusion | Alain | 35 s |

---

## Linda Boukhit

### Diapositive 1 : un bloc HDFS qui casse (40 s)

Bonjour, nous sommes TeamAI : Alain, Nassim, Bachar et moi, Linda.

Voici quatre lignes des journaux de HDFS, le système de fichiers de Hadoop. Un bloc est alloué, deux répliques arrivent, puis une exception. Là, ça casse. Mais pourquoi ?

Un administrateur de cluster fait face à des millions de lignes de ce type. Nous l'aidons de deux façons : un site qui repère les blocs anormaux, et un assistant local qui explique ce qui s'est passé.

Bachar, la détection.

**À savoir**
- HDFS_v1 : 575 061 blocs, dont 16 838 anomalies (2,9 %), et 29 types d'événements.
- L'étiquette dit qu'un bloc s'est mal terminé, jamais pourquoi.

## Bachar Ben Slama

### Diapositive 2 : architecture A (30 s)

Le volet A est un modèle que nous avons entraîné nous-mêmes. Chaque ligne de journal devient un code d'événement, et un BiLSTM lit la séquence d'un bloc pour donner un score d'anomalie.

Exporté en ONNX, ce modèle de 57 ko tourne dans le navigateur : les journaux ne quittent pas la machine, et l'hébergement est gratuit.

Linda, le volet B.

**À savoir**
- BiLSTM : plongement de dimension 16, 32 unités par sens, entraîné en six minutes sur un processeur de portable.
- Il lit les 50 premiers événements d'un bloc.

## Linda Boukhit

### Diapositive 3 : architecture B (40 s)

Le volet B explique. Son principe : le modèle rédige, le code calcule et vérifie.

Le code tire des journaux les faits vérifiables. Gemma 4 E4B, un petit modèle exécuté en local avec llama.cpp, rédige ensuite une réponse qui sépare les faits des hypothèses, et des contrôles vérifient chaque référence avant l'affichage.

Nous l'avons adapté par LoRA, sur 200 exemples rédigés et relus par l'équipe.

Bachar vous montre le site.

**À savoir**
- La chaîne peut aussi fonctionner avec trois agents (recherche, rédaction, contrôle). Nous retenons un seul agent avec le LoRA : c'est la configuration la mieux notée.
- Une recherche documentaire peut ajouter des passages de la documentation HDFS, mais elle apporte encore peu.

## Bachar Ben Slama

### Démo A : le site de détection (110 s)

Voici le site, en ligne sur GitHub Pages. Je charge un exemple de plusieurs blocs, tiré de la validation.

L'analyse est immédiate, car tout se calcule ici, dans le navigateur. Pour chaque bloc, on voit la classe, le score et sa position par rapport au seuil.

Je ne garde que les anomalies, et je déplie la séquence de ce bloc : ce sont les événements que le modèle a lus. C'est tout ce que le volet A peut dire. Il signale, il n'explique pas.

L'export CSV garde le seuil et l'empreinte du modèle, pour tracer chaque décision.

Sur le test réservé, ce modèle atteint une macro-F1 de 0,994, avec deux fois moins de fausses alertes que notre référence.

Nassim, l'explication.

**À l'écran**
1. Laisser la diapositive 4 « Place à la démo » à l'écran, puis basculer sur l'onglet du site, déjà ouvert : https://lindaboukhit.github.io/TeamAI/
2. Cliquer sur « Plusieurs blocs », puis sur « Analyser les logs ».
3. Montrer le bilan du lot, puis la barre de score d'un bloc avec le repère du seuil.
4. Activer le filtre des anomalies, puis déplier la séquence d'un bloc anormal.
5. Cliquer sur « Exporter en CSV ».

**À savoir**
- Rejouer ce parcours la veille, sur la machine qui projettera.
- Seuil de 0,408, choisi sur la validation. Le score n'est pas une probabilité calibrée.
- Python et Chrome prennent exactement les mêmes décisions sur les 86 260 blocs du test.
- En cas de problème réseau : lancer la vidéo du volet A et la commenter de la même façon.

## Nassim Mezzai

### Démo B : l'explication en local (140 s)

Voici Vigie, notre assistant local. Il tourne sur mon portable, avec une carte graphique de 6 Go, sans aucun appel à internet.

Je charge l'exemple de bloc anormal, tiré lui aussi de la validation, et je lance l'analyse avec le modèle adapté et un seul agent.

Pendant qu'il travaille : le code a déjà calculé les faits du bloc. Le modèle ne fait que rédiger, puis sa réponse passe les contrôles avant d'être affichée.

Voici le résultat. D'abord un résumé, puis les faits observés, chacun relié à une ligne du journal. Ensuite les hypothèses, présentées comme telles, et les informations qui manquent pour conclure.

Le modèle ne prétend pas connaître la cause, puisque le jeu de données ne la donne jamais. Il dit ce qui s'est passé et ce qu'il faudrait vérifier.

Alain, ce que vaut cette explication.

**À l'écran**
1. Avant la soutenance : lancer `python -m volet_b.app.app` et ouvrir http://127.0.0.1:7860.
2. Avant la soutenance : récupérer la dernière version du dépôt, puis vérifier dans « Réglages du moteur » que « 1 agent », « adapté » et le chemin de l'adaptateur sont bien remplis. Lancer une analyse à blanc pour charger le modèle.
3. Pendant la démo : cliquer sur « Exemple : bloc anormal », puis sur « Analyser la trace ».
4. Parler pendant le calcul, puis faire défiler le résultat : résumé, faits, hypothèses, informations manquantes.

**À savoir**
- Depuis la correction du 28/11 (PR #93), l'interface démarre en « 1 agent », « adapté », avec l'adaptateur déjà renseigné. Avant cette correction, le mode 1 agent appelait une ancienne chaîne et chaque analyse était rejetée (« invalid_json ») : la démo doit tourner sur la version corrigée.
- Trois agents sont environ trois fois plus lents et moins bien notés : ne pas les utiliser pendant la démo.
- La première analyse charge le modèle et prend plus de temps : c'est pour cela qu'on la lance à blanc avant.
- Sur la RTX 3050, le modèle occupe 3,7 Gio et génère environ 27 tokens par seconde.
- L'interface refuse tout bloc du test réservé, et traite cinq blocs au plus.
- Si le modèle ne se charge pas : lancer `demo_B_secours_oral.mp4` et la commenter de la même façon. Le mode factice de l'interface ne donne pas de vrais résultats, ne pas le présenter comme une démonstration.

## Alain Evina

### Diapositive 5 : ce que vaut l'explication (45 s)

Une réponse bien formée n'est pas forcément juste. Deux annotateurs ont donc noté 30 cas du test réservé à l'aveugle, sans savoir quelle configuration ils lisaient.

Avec le LoRA, la note passe de 7,03 à 7,87 sur 8. Le gain vient surtout de l'exactitude des faits : le modèle adapté n'affirme presque plus d'ordre entre des événements de la même seconde, un cas sur 80 au lieu de 35.

Trois agents font moins bien qu'un seul, pour trois fois plus de temps.

**À savoir**
- Revenir au PDF de la présentation courte et passer de la diapositive 4 à la 5. C'est la diapositive 8 de la version complète.
- La note sur 8 combine exactitude des faits, appui sur les sources, abstention et utilité.
- Accord entre annotateurs faible à modéré avant confrontation, mais même classement avec les notes indépendantes.
- Échantillon réduit : 30 cas, annotateurs de l'équipe, pas de test de significativité.

### Diapositive 6 : conclusion (35 s)

Pour conclure : détecter est livré, expliquer exige des preuves.

Le volet A, maîtrisé de bout en bout, est rapide, gratuit et fiable pour signaler. Le volet B, emprunté, apporte la langue, mais son contrôle se construit autour de lui : faits calculés, contrôles, et adaptation sur nos propres exemples.

Les deux se complètent : A trie, B explique les blocs signalés. Merci, nous sommes prêts pour vos questions.

**S'il reste du temps** (au moins 1 min 30 avant la fin du créneau, avant les questions) : « Pour finir, le projet en une minute. » Lancer `TeamAI_presentation_1min.mp4` en plein écran, son activé. Sinon, ne pas la lancer : elle figure dans le courriel de remise.

**À savoir**
- Enchaîner A puis B : A signale 3 % des blocs du test. Expliquer seulement ceux-là prendrait environ 18 heures de GPU au lieu de 590 heures. Ces durées sont calculées, pas mesurées.
