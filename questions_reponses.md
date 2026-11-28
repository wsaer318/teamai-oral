# Questions possibles et réponses (soutenance TeamAI)

**Règle de la soutenance** : c'est l'enseignant qui choisit qui répond, et pas forcément le responsable de la partie concernée. Les questions sont rangées par domaine principal de chacun, mais **tout le monde doit pouvoir répondre à toutes**.

Trois réflexes pour toutes les réponses :
- **Distinguer validation et test.** On règle sur la validation, on mesure une seule fois sur le test.
- **Dire « non mesuré » plutôt qu'inventer un chiffre.**
- **Répondre en deux ou trois phrases**, puis s'arrêter. Si l'enseignant veut plus, il relancera.

Les chiffres viennent du rapport final (chapitres indiqués entre parenthèses).

---

## Linda Boukhit : pilotage, recherche documentaire, agents, interface

**L1. Comment vous êtes-vous organisés ?**
Chaque tâche est un ticket Jira avec un responsable, un relecteur et un critère de fin. Le travail se fait sur une branche par ticket, puis passe par une demande de fusion relue par un autre membre avant d'entrer dans `dev`. Au total, 87 demandes de fusion ont été intégrées, chacune après les tests automatiques (ch. 7.2).

**L2. Le board Jira a-t-il vraiment servi, ou l'avez-vous rempli après coup ?**
Il a été construit le 6 octobre, avant l'essentiel du travail : 7 épopées, 5 sprints alignés sur les jalons, des tickets avec leurs dépendances. Il a servi au pilotage réel. Nous reconnaissons deux défauts : les sprints n'ont pas toujours été tenus à jour, et une automatisation a fermé un ticket de mesures alors que les mesures n'étaient pas faites (ch. 7.2).

**L3. Avez-vous tenu des réunions ?**
Pas de réunions planifiées avec compte rendu écrit : les échanges se sont faits par messagerie et dans les relectures de code, et le journal des décisions en a tenu lieu. C'est un point que nous changerions : des points courts et réguliers, avec un compte rendu (ch. 7.1 et 7.4).

**L4. Quelles difficultés avez-vous rencontrées en équipe ?**
Le jalon de mi-parcours a été manqué, et nous avons rattrapé avec un sprint dès le 6 octobre. Le passage de SmolLM2 à Gemma, le 27 octobre, a décalé toutes les tâches qui en dépendaient : les agents et l'interface, prévus pour les 9 et 13 novembre, ont été intégrés le 24. Les désaccords, surtout techniques, ont été tranchés en revenant aux données (ch. 7.3).

**L5. Comment fonctionne votre recherche documentaire ?**
Le corpus compte 51 passages de la documentation officielle de HDFS. Nous combinons une recherche par le sens (plongements BGE, index FAISS) et une recherche par mots-clés (BM25), fusionnées par rang réciproque. Les événements du bloc sont reformulés en anglais pour interroger la documentation (ch. 4.5).

**L6. BM25 seul fait 69 % et l'hybride 66 %. Pourquoi garder l'hybride ?**
C'est vrai : sur cette mesure, BM25 seul fait un peu mieux. L'écart est faible, et le vrai problème est ailleurs : la documentation décrit le fonctionnement normal de HDFS, pas les pannes, et 19 des 29 types d'événements n'y ont aucun passage utile. Simplifier en BM25 seul serait une piste raisonnable, mais nous ne l'avons pas mesurée sur le test.

**L7. La recherche documentaire sert-elle à quelque chose ?**
Pas encore de façon démontrée. Sur les 80 cas du test, elle ne renvoie que 4 passages distincts. Nous avions prévu un seuil de pertinence, mais les mesures sur la validation ont montré qu'il retirait autant de bons passages que de mauvais, donc nous l'avons abandonné (ch. 4.5 et 5.2).

**L8. Pourquoi trois agents, et pourquoi ce n'est pas la configuration retenue ?**
L'idée était qu'un agent de contrôle repère des erreurs que les contrôles automatiques ne voient pas, comme une chronologie inversée. En pratique, il était trop strict : avec le modèle de base, il demande une correction dans 137 passages sur 146. Les trois agents sont moins bien notés qu'un agent seul et trois fois plus lents, donc nous retenons un agent avec le LoRA (ch. 4.6 et 5.3).

**L9. Qu'avez-vous appris sur les agents ?**
Un agent de contrôle doit recevoir exactement le même contrat que l'agent qu'il contrôle. Sinon, il rejette de bonnes réponses au nom de règles qu'il invente. Sur 48 refus liés à l'ordre des événements, 33 seulement étaient justifiés (ch. 4.6 et 5.2).

**L10. Que permet l'interface locale ?**
L'interface Gradio n'est accessible que depuis le poste. On colle des journaux ou on importe un fichier, on choisit le modèle (de base ou adapté) et le mode (un ou trois agents). Elle affiche le résumé, les faits, les hypothèses, les informations manquantes et les sources, et ne montre une réponse structurée que si elle passe les contrôles. Elle traite cinq blocs au plus et refuse tout bloc du test réservé (ch. 4.7).

---

## Bachar Ben Slama : volet A, modèle et site

**B1. Pourquoi un BiLSTM, et pas un modèle plus gros ?**
Le modèle doit tourner dans le navigateur, sur un site statique et gratuit. Le BiLSTM pèse 57 ko et suffit : il bat la référence sur le test, avec deux fois moins de fausses alertes. Un modèle plus gros alourdirait le téléchargement sans besoin démontré (ch. 3).

**B2. Décrivez l'architecture du modèle.**
Un plongement de dimension 16 sur 31 entrées (les 29 événements, un code de remplissage et un code « inconnu »). Puis un LSTM bidirectionnel de 32 unités par sens, une moyenne sur les positions réelles, une couche linéaire et une sigmoïde. Cinq époques, lots de 512, taux d'apprentissage 0,001, environ six minutes sur un processeur de portable (ch. 3.2).

**B3. Pourquoi un seuil de 0,408 et pas 0,5 ?**
Pour une surveillance, une anomalie manquée coûte plus cher qu'une fausse alerte. Avec 0,99, le modèle manquait 21 anomalies sur la validation ; avec 0,408, une seule, au prix de 59 fausses alertes au lieu de 23. Le seuil a été choisi sur la validation et figé avant l'ouverture du test, sans toucher aux poids (ch. 3.3).

**B4. Quelles erreurs fait le modèle sur le test ?**
58 fausses alertes et 3 anomalies manquées sur 86 260 blocs. Les trois anomalies manquées ont toutes une séquence jamais vue à l'entraînement. Nous ne connaissons pas leur cause, car le jeu ne la fournit pas (ch. 3.4).

**B5. Comment être sûr que le navigateur donne le même résultat que Python ?**
Nous avons recalculé dans Chrome les 86 260 scores du test et les avons comparés aux scores Python, sans rien ajuster. Aucune décision ne diverge, et l'écart maximal est de 2,4 × 10⁻⁷. Le prétraitement existe en Python et en JavaScript, et des tests vérifient qu'il produit les mêmes codes (ch. 3.5).

**B6. Pourquoi servir la version FP32 et pas l'INT8, plus légère ?**
L'INT8 prend exactement les mêmes décisions sur le test pour 22 570 octets au lieu de 56 806. Mais la version FP32 est la seule dont la parité avec Python a été vérifiée sur tout le test, et 57 ko ne posent aucun problème de téléchargement (ch. 3.4).

**B7. Les journaux de l'utilisateur partent-ils sur un serveur ?**
Non. ONNX Runtime Web exécute le modèle en WebAssembly, dans un Web Worker, directement dans le navigateur. Le site, hébergé sur GitHub Pages, ne reçoit jamais les journaux (ch. 3.5).

**B8. Le score affiché est-il une probabilité ?**
Non, il n'est pas calibré, et le site l'indique en permanence. Il sert à comparer au seuil. Le site prévient aussi qu'un extrait de journal ne garantit pas qu'un bloc est complet (ch. 3.5).

**B9. Que se passe-t-il pour un bloc très long ?**
Le modèle lit les 50 premiers événements d'un bloc. Au-delà, la séquence est tronquée, et le site affiche la troncature pour chaque bloc concerné (ch. 3.1).

**B10. Que fait le site, concrètement ?**
On colle des journaux, on importe un fichier de 10 Mo au plus ou on choisit un exemple tiré de la validation. Le site affiche un bilan du lot et, pour chaque bloc, la classe, le score comparé au seuil et la séquence dépliable. On peut filtrer les anomalies et exporter un CSV qui reprend le seuil et l'empreinte du modèle (ch. 3.5).

---

## Nassim Mezzai : données, évaluation du volet A, adaptation

**N1. Quelles données avez-vous utilisées ?**
HDFS_v1, de la collection Loghub : les journaux d'un cluster Hadoop de plus de deux cents nœuds. Après regroupement par bloc, on obtient 575 061 blocs, dont 16 838 anomalies (2,9 %), et 29 types d'événements (ch. 2.1).

**N2. Comment avez-vous découpé les données ?**
Une seule partition pour les deux volets, stratifiée selon l'étiquette, avec une graine fixe : 70 % entraînement, 15 % validation, 15 % test. Chaque bloc n'appartient qu'à une partition (ch. 2.2).

**N3. Des séquences identiques en entraînement et en test, ce n'est pas une fuite ?**
Ce n'est pas une fuite d'identifiant, puisqu'un bloc n'est que dans une partition. Mais le jeu ne compte que 18 373 séquences distinctes, donc beaucoup de séquences du test ont déjà été vues. C'est pourquoi nous publions toujours un second chiffre, sur les 1 962 blocs du test à séquence inédite (ch. 2.2).

**N4. Pourquoi une régression logistique comme référence ?**
Elle compte les événements d'un bloc sans tenir compte de leur ordre. La comparer au BiLSTM mesure donc précisément ce qu'apporte la lecture séquentielle. Sur les séquences inédites, le BiLSTM passe de 0,958 à 0,971 de macro-F1 (ch. 3.2 et 3.4).

**N5. Avez-vous touché au test pendant le développement ?**
Non pour les choix : seuil, consigne, exemples et hyperparamètres ont été fixés sur la validation, et chaque test n'a été ouvert qu'une fois. Nous déclarons un précédent : un fichier de résultats de la régression logistique contenait déjà des mesures sur le test avant l'ouverture officielle. Il n'a servi à aucun réglage (ch. 2.3 et 3.6).

**N6. Pourquoi entraîner le LoRA sur Kaggle et pas sur votre machine ?**
Le seul poste équipé a une RTX 3050 de 6 Go. Même chargé en 4 bits, Gemma 4 E4B ne tient pas à l'entraînement : ses seules tables de plongement pèsent environ 6,5 Gio, et l'entraînement a atteint 11 Go. Nous avons donc entraîné sur un GPU T4 de 15 Gio, puis appliqué l'adaptateur sur le poste local (ch. 4.4).

**N7. Quelles difficultés pour l'entraînement LoRA ?**
D'abord la mémoire : la perte était calculée sur tout le vocabulaire de 262 144 tokens, à toutes les positions. Nous ne la calculons plus que sur la partie de réponse à apprendre. Ensuite des gradients non finis, car la T4 ne gère pas le format bf16 : un facteur d'échelle initial plus bas et un écrêtage des gradients ont réglé le problème. Il a fallu quatre semaines entre le premier essai et le premier entraînement abouti (ch. 4.4 et 7.3).

**N8. Quels réglages LoRA, et comment avez-vous choisi ?**
Deux réglages fixés à l'avance, entraînés 400 pas chacun : rang 8 sur les couches requête et valeur, et rang 16 sur requête, clé, valeur et sortie. Ils sont à égalité parfaite sur la validation : 39 réponses acceptées sur 40. La règle ne prévoyait pas de départage, c'est l'ordre de la configuration qui a retenu le rang 8. Nous le signalons comme un départage constaté, pas décidé (ch. 4.4).

**N9. Comment savez-vous que l'adaptateur agit vraiment ?**
Appliqué avec un poids nul, il donne une sortie identique, caractère pour caractère, à celle du modèle de base. Avec un poids de 1, la sortie change. L'adaptateur agit donc malgré le passage du format NF4 de l'entraînement au format Q4_0 de l'inférence (ch. 4.4).

**N10. Comment s'est déroulée la notation à l'aveugle ?**
Deux annotateurs ont noté 120 réponses : les quatre configurations sur 30 cas, dans un ordre aléatoire et sans savoir quelle configuration les avait produites. Chaque réponse reçoit 0 à 2 points sur quatre critères : exactitude des faits, appui sur les sources, abstention justifiée, utilité. Ils ont ensuite confronté leurs fiches en revenant aux lignes brutes (ch. 5.3).

**N11. Votre accord entre annotateurs est faible. Les résultats sont-ils fiables ?**
L'accord indépendant était faible à modéré, avec un kappa pondéré de 0,17 à 0,49 selon le critère. Mais le classement des configurations est le même avec les notes indépendantes et après confrontation : le LoRA à un agent arrive en tête dans les deux cas (7,87). Nous restons prudents : 30 cas, des annotateurs membres de l'équipe, aucun test de significativité (ch. 5.3).

---

## Alain Evina : modèle de langage, garde-fous, évaluation du volet B, comparaison

**A1. Pourquoi Gemma 4 E4B ?**
Nous avons commencé avec SmolLM2-1.7B, abandonné surtout pour sa qualité : il ignorait les lignes d'avertissement et inventait des informations absentes de la trace. Sa lenteur tenait surtout à la première configuration, en pleine précision sur un processeur (0,64 token par seconde) ; en 4 bits avec llama.cpp, il passait à 1,9 token par seconde sur la même trace. Ce n'était donc pas le critère décisif. Sur 40 blocs de validation, Gemma 4 E4B dans sa version QAT en 4 bits respectait le format partout, proposait des hypothèses sur les blocs anormaux et aucune sur les blocs sains. Granite, Qwen et SmolLM3 ont été écartés (ch. 4.1).

**A2. Qu'est-ce que QAT, et pourquoi llama.cpp ?**
QAT signifie que le modèle a été entraîné en tenant compte de la quantification : il perd moins en passant en 4 bits. llama.cpp est un moteur d'inférence en C++ optimisé pour ces modèles quantifiés. Sur le poste cible, il occupe 3,7 Gio de mémoire graphique et génère environ 27 tokens par seconde (ch. 4.1 et 9.3).

**A3. Comment limitez-vous les hallucinations ?**
Le modèle ne fait que rédiger. Le code calcule les faits avant, la réponse suit un schéma JSON fermé à six champs, et des contrôles vérifient ensuite la recopie des faits et l'existence de chaque référence. Cela réduit les inventions sans les supprimer : la relecture humaine a encore trouvé des chronologies fausses et des causalités non démontrées (ch. 4.2).

**A4. Pourquoi seulement deux événements autorisent une hypothèse ?**
Parce qu'une cause proposée ne serait pas vérifiable : le jeu ne donne jamais la cause d'une anomalie. Nous avons donc fermé le catalogue à E7 (échec de lecture du flux) et E20 (bloc introuvable sur le DataNode). Dans le jeu d'adaptation, 61 % des anomalies d'entraînement n'ont aucune hypothèse (ch. 4.2 et 6.4).

**A5. Qu'est-ce que la consigne v16 ?**
C'est la seizième version de la consigne, mise au point uniquement sur des blocs de validation, puis figée. Toutes les mesures, avant et après LoRA, utilisent cette même consigne, ce qui les rend comparables (ch. 4.2).

**A6. Comment avez-vous construit les exemples d'adaptation ?**
Nous avons tiré 240 blocs de l'entraînement et de la validation, en quatre lots de 60, un par membre. Pour chaque bloc, un brouillon produit par la chaîne a été corrigé à la main en revenant aux lignes brutes : 43 % ont dû être modifiés. Deux lots ont ensuite été relus par un second membre. Le jeu final compte 200 exemples d'entraînement et 40 de validation, sans aucun bloc du test (ch. 4.3).

**A7. Le LoRA améliore-t-il vraiment les réponses ?**
Oui, sur la forme et sur le fond. À un agent, les résumés qui affirment un ordre entre événements passent de 35 à 1 sur 80. La note à l'aveugle passe de 7,03 à 7,87 sur 8, surtout grâce à l'exactitude des faits (de 1,63 à 1,93 sur 2). Avec seulement 200 exemples, l'effet est net, mais à confirmer sur un échantillon plus large (ch. 5.2 et 5.3).

**A8. Pourquoi les ordres affirmés sont-ils un problème ?**
Beaucoup d'événements d'un même bloc sont enregistrés dans la même seconde. Écrire « débuté par » ou « suivi de » affirme donc souvent un ordre que la trace ne permet pas d'établir. Les contrôles automatiques ne le repèrent pas, d'où l'intérêt de la relecture humaine (ch. 5.2).

**A9. Lequel des deux volets est le meilleur ?**
Ils ne font pas la même chose : A décide si un bloc est anormal, B aide à comprendre ce qui s'est passé. Nous les comparons donc axe par axe. A est rapide, léger, gratuit et entièrement maîtrisé ; B produit une lecture structurée mais coûte beaucoup plus en calcul. Ils sont complémentaires (ch. 6).

**A10. Pourquoi ne pas enchaîner les deux volets ?**
C'est l'usage naturel : A trie tous les blocs, B n'explique que ceux que A signale. Sur le test, A en signale 2 581, soit 3 %. Il faudrait environ 18 heures de GPU au lieu de 590 pour tout expliquer ; ce sont des durées calculées, pas mesurées. Il ne faudrait pas transmettre le verdict de A à B, et il faudrait évaluer la chaîne comme un troisième système (ch. 6.3).

**A11. Quels sont les cinq outils novateurs ?**
Laya, un encodeur de décision calibrée, que nous avons abandonné. Les notebooks Kaggle sur GPU T4, llama.cpp avec le format GGUF, Jira avec ses automatisations et son lien avec GitHub, et PEFT avec QLoRA, que nous avons conservés. Aucun membre de l'équipe ne les avait utilisés avant le projet (ch. 9).

**A12. Pourquoi Laya a-t-il été abandonné ?**
Nous voulions qu'il décide quand le système doit s'abstenir. Utilisé sans adaptation, il ne distinguait pas les blocs en échec des blocs normaux : une aire sous la courbe de 0,47, le niveau du hasard. L'adapter sur nos étiquettes en aurait fait un second détecteur, rôle déjà tenu par le volet A (ch. 9.1).

---

## Questions transverses (tout le monde)

**T1. Que feriez-vous avec un mois de plus ?**
Noter un échantillon plus large avec des annotateurs extérieurs, renforcer les contrôles de chronologie et de causalité, et revoir le contrôleur à trois agents en lui donnant exactement le contrat du rédacteur. Puis enchaîner A et B, et évaluer cette chaîne (ch. 10.1).

**T2. Votre système peut-il trouver la cause d'une panne ?**
Non, et c'est une limite des données, pas du modèle. Ni les journaux, ni la documentation, ni les étiquettes ne disent pourquoi un bloc a échoué. Pour apprendre des causes, il faudrait des journaux avec des pannes injectées et connues (ch. 6.4 et 10).

**T3. Qu'est-ce qui vous a le plus surpris ?**
Qu'un format valide ne garantisse pas une réponse juste : une réponse peut passer tous les contrôles et inverser une chronologie. Et qu'un résultat négatif bien documenté, comme les trois agents ou Laya, apprenne autant qu'un gain.

**T4. Combien de temps avez-vous passé sur le projet ?**
Nous n'avons pas relevé les heures, c'est une faiblesse que nous reconnaissons. L'écart entre prévu et réel s'apprécie en dates : sur le volet B, l'entraînement final et les mesures sur le test n'ont eu lieu que le 25 novembre. Nous voyons trois causes : des dépendances en chaîne, le temps d'appropriation des nouveaux outils, et la production de données de qualité, que nous avions sous-estimée (ch. 7.3).

**T5. Que changeriez-vous dans votre façon de travailler ?**
Figer tôt le modèle, le jeu de test et la grille d'évaluation. Planifier l'annotation comme une vraie tâche, avec une calibration commune des annotateurs. Tenir des points d'équipe courts et réguliers, et vérifier le critère de fin avant de fermer un ticket (ch. 7.4).

**T6. Comment avez-vous utilisé les assistants IA ?**
Chaque usage est consigné dans le journal du projet : la date, la personne, l'outil, l'usage, le résultat et sa vérification, et les limites. Les résultats que nous présentons reposent sur des mesures conservées avec leurs données brutes, ce qui permet de vérifier chaque chiffre.

**T7. Pourquoi votre volet B est-il si lent ?**
Il rédige une réponse complète, puis la contrôle et la corrige parfois : 24,6 secondes par cas sur T4 avec le LoRA à un agent, 74 à 84 secondes à trois agents. Sur le poste cible, la génération tourne à environ 27 tokens par seconde. C'est acceptable pour expliquer quelques blocs signalés, pas pour tout un cluster (ch. 5.2 et 6).

**T8. Le site du volet A et l'application du volet B sont-ils reproductibles ?**
Oui. Pour A, nous conservons les empreintes du modèle et des partitions, et le seuil est figé. Pour B, nous conservons les empreintes de la consigne, du schéma, des entrées de test et de l'adaptateur. Les poids de Gemma, trop volumineux, restent hors du dépôt, mais se téléchargent à une révision figée (ch. 6.1 et annexe A).
