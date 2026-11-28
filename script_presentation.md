# Script de la présentation TeamAI (8 minutes)

Support : les 13 diapositives de la présentation (`docs/soutenance/presentation` dans le dépôt TeamAI).

Pour chaque diapositive :
- **le texte à dire**, calibré pour tenir les 8 minutes à quatre ;
- **À savoir** : les détails à connaître pour parler avec assurance et répondre aux questions. Ils ne se disent pas.

| Diapo | Sujet | Qui | Durée |
|---|---|---|---|
| 1 | Un bloc HDFS qui casse | Linda | 40 s |
| 2 | Architecture A | Bachar | 35 s |
| 3 | Architecture B | Linda | 45 s |
| 4 | Garde-fous | Alain | 40 s |
| 5 | Résultats du volet A | Bachar | 45 s |
| 6 | Volet B, validation | Alain | 35 s |
| 7 | Volet B, test, mesures automatiques | Nassim | 45 s |
| 8 | Volet B, test, notation à l'aveugle | Nassim | 45 s |
| 9 | Recherche documentaire et Laya | Linda | 30 s |
| 10 | Comparaison par axes | Bachar | 40 s |
| 11 | Défauts et feuille de route | Alain | 30 s |
| 12 | Organisation | Alain | 20 s |
| 13 | Conclusion | Nassim | 30 s |

Le texte fait environ 1 080 mots : 8 minutes à un débit soutenu, sans précipitation mais sans longue pause. Chronométrez une répétition complète. Si vous dépassez, raccourcissez d'abord les diapositives 9 et 11.

Relais : celui qui termine annonce le suivant par son prénom, et celui qui prend la parole avance lui-même la diapositive.

---

## Linda Boukhit (diapositives 1, 3 et 9)

### Diapositive 1 : un bloc HDFS qui casse (40 s)

Bonjour, nous sommes TeamAI : Alain, Nassim, Bachar et moi, Linda.

Voici quatre lignes des journaux de HDFS, le système de fichiers de Hadoop. Un bloc de données est alloué, deux répliques arrivent, puis une exception : impossible de lire le flux. Là, ça casse. Mais pourquoi ?

Un administrateur de cluster fait face à des millions de lignes de ce type. Nous voulons l'aider à repérer les blocs qui tournent mal, puis à comprendre ce qui s'est passé.

Bachar commence par la détection.

**À savoir**
- HDFS_v1 vient de Loghub : 575 061 blocs, 16 838 anomalies, 29 types d'événements (E1 à E29).
- Seulement 18 373 séquences distinctes : la plupart des blocs répètent le déroulé d'autres blocs. C'est pour cela que nous isolons les séquences inédites dans le test.
- L'étiquette dit qu'un bloc s'est mal terminé, jamais pourquoi. C'est la limite qui structure tout le volet B.

### Diapositive 3 : architecture B (45 s)

Le volet B ne détecte pas, il explique. Son principe : le modèle rédige, le code calcule et vérifie.

D'abord, le code tire des journaux les faits vérifiables : quels événements, combien de fois, dans quel ordre. Une recherche documentaire, par le sens et par les mots-clés, récupère des passages de la documentation HDFS.

Ensuite, Gemma 4 E4B, un petit modèle exécuté en local avec llama.cpp, rédige l'explication. La chaîne fonctionne avec un agent, ou avec trois : recherche, rédaction et contrôle. Le tout s'utilise dans une interface locale.

Alain, les garde-fous.

**À savoir**
- Gemma 4 E4B QAT, format GGUF Q4_0 : 3,7 Gio de mémoire graphique et environ 27 tokens par seconde sur la RTX 3050 de 6 Go du poste cible.
- Avant Gemma, nous avons essayé SmolLM2-1.7B, abandonné surtout pour sa qualité : il ignorait les avertissements et inventait des informations. Les 0,64 token par seconde venaient de la pleine précision sur CPU ; en 4 bits avec llama.cpp, il montait à 1,9 token par seconde. Granite, Qwen et SmolLM3 ont aussi été écartés sur la validation.
- L'interface Gradio n'est accessible que depuis le poste. Elle traite au plus cinq blocs et refuse tout bloc du test réservé.
- La configuration retenue au final est le LoRA avec un seul agent.

### Diapositive 9 : recherche documentaire et Laya (30 s)

Nous documentons aussi ce qui n'a pas marché.

Sur la validation, la recherche documentaire retrouve le bon passage dans deux cas sur trois. Mais sur le test, elle ne renvoie que quatre passages différents pour 80 cas. La raison est simple : la documentation HDFS décrit le fonctionnement normal, pas les pannes.

Nous avons aussi essayé Laya, un modèle censé décider quand s'abstenir. Avec une aire sous la courbe de 0,47, il ne fait pas mieux que le hasard : nous ne l'avons pas intégré.

Bachar compare les deux volets.

**À savoir**
- Corpus : 51 passages de la documentation officielle. Index dense BGE avec FAISS, index lexical BM25, fusion par rang réciproque.
- Sur 306 traces de validation, avec trois passages renvoyés : 66 % pour l'hybride, 69 % pour BM25 seul, 35 % pour le dense seul.
- 19 des 29 types d'événements n'ont aucun passage utile dans la documentation.
- Un seuil de pertinence était prévu. Les mesures ont montré qu'il retirait autant de bons passages que de mauvais, donc il a été abandonné.
- Laya : question choisie sur 40 blocs de validation, puis mesurée une seule fois sur 40 autres. Abandonné après une journée d'essai.

---

## Bachar Ben Slama (diapositives 2, 5 et 10)

### Diapositive 2 : architecture A (35 s)

Dans le volet A, nous entraînons notre propre modèle.

Chaque ligne de journal devient un code d'événement, de E1 à E29. Un BiLSTM, un réseau récurrent qui lit la séquence dans les deux sens, donne un score d'anomalie entre 0 et 1.

Exporté en ONNX, ce modèle de 57 ko tourne directement dans le navigateur. Il n'y a pas de serveur : les journaux ne quittent jamais la machine de l'utilisateur, et l'hébergement est gratuit.

Linda présente le volet B.

**À savoir**
- Architecture : plongement de dimension 16, LSTM bidirectionnel de 32 unités par sens, moyenne sur les positions réelles, couche linéaire et sigmoïde.
- Entraînement : 5 époques, lots de 512, taux d'apprentissage 0,001, environ six minutes sur un processeur de portable.
- Le modèle lit les 50 premiers événements d'un bloc. Au-delà, le site signale la troncature.
- Le site est construit avec Vite et publié sur GitHub Pages. ONNX Runtime Web en WebAssembly, dans un Web Worker, par lots de 64 blocs.
- Le même prétraitement existe en Python et en JavaScript, et des tests vérifient qu'ils donnent les mêmes codes.

### Diapositive 5 : résultats du volet A (45 s)

Voici les résultats sur le test réservé, que nous n'avons ouvert qu'une seule fois.

Nous comparons le BiLSTM à une référence simple : une régression logistique qui compte les événements sans tenir compte de leur ordre.

Sur les séquences jamais vues à l'entraînement, la macro-F1 passe de 0,958 à 0,971. Le BiLSTM divise aussi par deux les fausses alertes, de 116 à 58, pour une anomalie manquée de plus.

Sur les 86 260 blocs du test, la macro-F1 atteint 0,994. Python et Chrome prennent les mêmes décisions, et le site traite environ 6 200 blocs par seconde.

Le seuil a été fixé sur la validation, avant le test, pour privilégier le rappel.

Alain, le volet B.

**À savoir**
- Chiffres exacts : macro-F1 0,9938 contre 0,9882 sur le test complet, 0,9714 contre 0,9576 sur les 1 962 séquences inédites.
- Les trois anomalies manquées par le BiLSTM ont toutes une séquence inédite.
- Seuil : avec 0,99, on manquait 21 anomalies sur la validation. Avec 0,408, on n'en manque plus qu'une, au prix de 59 fausses alertes au lieu de 23. Les poids n'ont pas changé.
- Parité : les 86 260 scores ont été recalculés dans Chrome. Aucune décision ne diverge et l'écart maximal est de 2,4 × 10⁻⁷.
- Une version INT8 prend les mêmes décisions pour 22 570 octets. Nous servons quand même la version FP32, la seule dont la parité a été vérifiée sur tout le test.
- Le score n'est pas une probabilité calibrée, et le site l'indique.

### Diapositive 10 : comparaison par axes (40 s)

L'un détecte, l'autre explique : nous comparons donc axe par axe.

En latence, A traite des milliers de blocs par seconde, B demande 25 à 84 secondes par cas. En contrôle, nous maîtrisons les poids du volet A, alors que ceux du volet B sont empruntés. En explicabilité, A donne une classe et un score, B des faits tirés de la trace et des hypothèses présentées comme telles.

En argent, les deux sont gratuits, mais B demande des heures de GPU là où A s'entraîne en six minutes sur un portable.

Alain, les défauts.

**À savoir**
- Les latences viennent de machines différentes (Chrome pour A, GPU T4 pour B). Ce sont des ordres de grandeur, pas une comparaison contrôlée.
- Dépendance : faible pour A (ONNX est un format ouvert). Plus forte pour B (poids de Google, llama.cpp, modèle de plongements, GPU distant pour l'entraînement).
- Le temps humain n'a pas été mesuré : nous n'avons pas relevé les heures passées.
- Les deux volets sont complémentaires : A trie, B explique. Sur le test, A signale 2 581 blocs, soit 3 %. Expliquer seulement ceux-là prendrait environ 18 heures de GPU, contre 590 heures pour tout le test. Ces durées sont calculées, pas mesurées.

---

## Alain Evina (diapositives 4, 6, 11 et 12)

### Diapositive 4 : garde-fous (40 s)

Un petit modèle laissé libre invente des identifiants ou affirme des causes. Nous ne lui confions donc que la rédaction.

Avant la génération, le code calcule les faits, et la consigne est figée après seize versions mises au point sur la validation.

Pendant la génération, la réponse doit suivre un schéma fermé, qui sépare les faits des hypothèses. Une hypothèse n'est permise que pour deux événements d'erreur précis.

Après la génération, on vérifie le format, la recopie des faits et chaque référence. Le modèle a droit à une seule correction.

Bachar, les résultats du volet A.

**À savoir**
- Le schéma JSON compte six champs : résumé, faits observés, hypothèses, informations manquantes, sources, abstention.
- Les deux événements qui autorisent une hypothèse sont E7 (échec de lecture du flux) et E20 (bloc introuvable sur le DataNode).
- Paramètres de génération : contexte de 4 096 tokens, 800 tokens de réponse au plus, température nulle, graine fixe, réflexion interne désactivée.
- Le garde anti-boucle a été ajouté après la validation v16. Nous ne lui attribuons aucun gain rétroactif.

### Diapositive 6 : volet B, validation (35 s)

Sur 40 blocs de validation inédits, avec le modèle de base, la forme est bonne : les 40 réponses respectent le contrat et recopient exactement les faits, et 39 passent tous les contrôles automatiques.

Mais la relecture humaine trouve deux chronologies fausses, trois causalités affirmées sans preuve et trois fausses références. Un format valide ne garantit donc pas une réponse juste.

C'est ce constat qui nous a menés à l'adaptation par LoRA.

Nassim, le LoRA.

**À savoir**
- Autres défauts relevés : 16 blocs sur 40 où la cause est indéterminée sans que le résumé le dise, et un résumé inutilisable parce qu'il se répète.
- Environ 30,6 secondes par bloc sur deux GPU T4, correction comprise.
- Une pseudo-référence a le bon format mais ne s'appuie sur rien de réel.

### Diapositive 11 : défauts et feuille de route (30 s)

Le volet A garde des fausses alertes et quelques anomalies manquées. Dans le volet B, chronologie et causalité restent fragiles, le contrôleur sort parfois du contrat, et la documentation apporte encore peu.

Nos priorités : aligner rédaction, contrôle et contrat sur la validation, mieux afficher l'incertitude et les preuves, et élargir le corpus documentaire.

**À savoir**
- La limite de fond tient aux données : ni les journaux, ni la documentation, ni les étiquettes ne disent pourquoi un bloc a échoué.
- Pour apprendre des causes, il faudrait des journaux avec des pannes injectées et connues.
- Les autres pistes : noter un échantillon plus large avec des annotateurs extérieurs, et enchaîner A puis B en évaluant la chaîne comme un troisième système.

### Diapositive 12 : organisation (20 s)

Notre règle : un ticket Jira, une branche, une demande de fusion relue par un autre membre. Des contrats de format communs ont permis à chacun d'avancer sans attendre les autres, et un journal trace nos décisions et l'usage des assistants.

Nassim conclut.

**À savoir**
- 87 demandes de fusion intégrées. Environ 380 tests Python et les tests du site, lancés automatiquement à chaque demande de fusion.
- `main` ne reçoit que les versions publiées, puisque le site se déploie depuis elle. `dev` sert à l'intégration.
- Le board a été construit le 6 octobre : 7 épopées, 5 sprints, et pour chaque ticket un responsable, un relecteur et un critère de fin.
- Sept contrats de format (C1 à C7) : journaux, séquences, modèle exporté, partitions, exemples annotés, passages documentaires, résultats.
- Le jalon de mi-parcours du 1er octobre a été manqué. Nous le reconnaissons dans le rapport.

---

## Nassim Mezzai (diapositives 7, 8 et 13)

### Diapositive 7 : volet B, test, mesures automatiques (45 s)

Nous avons rédigé et relu nous-mêmes 200 exemples de réponses justes, entraîné le LoRA sur des GPU T4 de Kaggle, puis évalué sur 80 cas de test gelés.

Avec un agent, 79 réponses sur 80 sont acceptées, avec ou sans LoRA. Mais le LoRA change la forme : les résumés qui affirment un ordre entre événements passent de 35 à un seul. Ces ordres étaient souvent faux, car beaucoup d'événements ont lieu dans la même seconde.

Avec trois agents, le contrôleur accepte 25 réponses au lieu de 9.

Mais « acceptée » ne veut pas dire « juste » : d'où la notation humaine.

**À savoir**
- Le jeu d'adaptation : 240 blocs, quatre lots de 60, un par membre. 43 % des brouillons ont dû être corrigés à la main, puis deux lots ont été relus par un second membre.
- QLoRA : modèle chargé en 4 bits pendant l'entraînement. Gemma ne tient pas sur 6 Go à l'entraînement (ses tables de plongement pèsent à elles seules 6,5 Gio), d'où le GPU T4 de 15 Gio.
- Deux réglages entraînés 400 pas chacun, à égalité sur la validation. Le réglage r8 (rang 8, couches requête et valeur) a été retenu par l'ordre de la configuration.
- L'adaptateur pèse 4,5 Mo et ajoute moins de 10 Mio de mémoire. Il est appliqué au modèle quantifié sans fusion.
- Les 80 cas : 35 blocs avec indice d'incident, 45 sans. Aucune hypothèse sur un bloc sain, dans aucune configuration.
- À trois agents avec le modèle de base, le contrôleur demande une correction dans 137 passages sur 146.

### Diapositive 8 : volet B, notation à l'aveugle (45 s)

Deux annotateurs ont noté 30 cas pour chacune des quatre configurations, sans savoir laquelle ils lisaient. La note sur 8 combine faits, sources, abstention et utilité.

Avec un agent, le LoRA passe de 7,03 à 7,87 sur 8, soit 0,84 point de plus. Le gain vient surtout de l'exactitude des faits, de 1,63 à 1,93 sur 2. Avec trois agents, il progresse aussi, de 6,52 à 7,18, mais reste en dessous de l'agent unique.

L'accord entre annotateurs était faible à modéré avant confrontation, mais le classement ne change pas avec les notes indépendantes. L'échantillon reste réduit.

Linda, la recherche documentaire.

**À savoir**
- 120 réponses notées en tout, dans un ordre aléatoire. La correspondance avec les configurations n'a été révélée qu'après le dépôt des deux fiches.
- Kappa pondéré avant confrontation : 0,35 (faits), 0,22 (sources), 0,17 (abstention), 0,49 (utilité).
- Confrontation : retour aux lignes brutes, 49 corrections acceptées, 2 contestées.
- Avec les notes indépendantes : 6,38 contre 7,87 à un agent.
- Pas de test de significativité, et les annotateurs sont membres de l'équipe.

### Diapositive 13 : conclusion (30 s)

Détecter est livré, expliquer exige des preuves.

Nous livrons un site public de détection dans le navigateur, et une chaîne locale qui propose une explication.

Nous retenons qu'un format valide ne garantit pas une réponse juste, qu'une hypothèse doit rester reliée à ses preuves, et qu'avec seulement 200 exemples relus, le LoRA améliore à la fois la forme et le fond.

Merci, nous sommes prêts pour vos questions.

**À savoir**
- Le contrôle d'un modèle emprunté se construit autour de lui : faits calculés, schéma fermé, contrôles et adaptateur entraîné sur nos exemples.
- Tous les réglages ont été décidés sur la validation, et chaque test n'a été ouvert qu'une fois.
- Un résultat négatif documenté est un résultat : trois agents et Laya nous ont autant appris que les gains.
