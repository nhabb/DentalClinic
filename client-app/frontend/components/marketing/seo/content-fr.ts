import type { LanguageContent } from "./pages";

/* Français. Tout ce qui est dit ici, Basmaflow le fait aujourd'hui ; gardez-le ainsi. */
export const FR: LanguageContent = {
  chrome: {
    home: "Accueil",
    features: "Fonctionnalités",
    whatYouCan: "Ce que vous pouvez faire",
    howItWorks: "Comment ça marche",
    sideBySide: "Côte à côte",
    questions: "Questions fréquentes",
    related: "Découvrir aussi",
    learnMore: "En savoir plus",
  },
  pages: {
    "/features/appointments": {
      metaTitle: "Logiciel de prise de rendez-vous pour cabinet dentaire",
      metaDescription:
        "Prenez, déplacez et confirmez les rendez-vous du cabinet dentaire dans un seul agenda : vues jour, semaine et mois, chaque dentiste dans sa colonne, glisser pour déplacer, aucun double rendez-vous. Essai gratuit de 14 jours.",
      eyebrow: "Rendez-vous et agenda",
      h1: "Un agenda de cabinet dentaire avec une colonne par praticien",
      intro:
        "Voyez les journées des dentistes côte à côte, prenez un rendez-vous en quelques clics et déplacez-le en le faisant glisser. Basmaflow garde un dentiste à un seul rendez-vous à la fois, enregistre chaque changement et prévient le patient sur WhatsApp.",
      points: [
        { title: "Vues jour, semaine et mois", text: "Changez de vue en un clic. La vue jour donne une colonne à chaque dentiste : l'accueil voit qui est libre maintenant." },
        { title: "Glisser pour déplacer, glisser pour allonger", text: "Déplacez un rendez-vous vers une autre heure, un autre jour ou un autre dentiste en le faisant glisser, ou allongez-le. Basmaflow demande s'il s'agit d'une correction ou d'un report." },
        { title: "Aucun double rendez-vous", text: "Un dentiste ne peut être que dans un rendez-vous à la fois. Si deux personnes réservent le même créneau au même moment, la seconde est prévenue avant tout enregistrement." },
        { title: "Confirmer, reporter, annuler, absent", text: "Chaque rendez-vous affiche son statut en couleur. Un rendez-vous reporté reste lié au nouveau, il ne ressemble jamais à un patient perdu." },
        { title: "Confirmations et rappels automatiques", text: "Le patient reçoit la confirmation et un rappel la veille ou le matin même, par WhatsApp ou par e-mail." },
        { title: "Patients sans rendez-vous et tableau des salles", text: "Enregistrez l'arrivée des patients et suivez-les de la salle d'attente au fauteuil." },
      ],
      steps: [
        { title: "Ajoutez vos dentistes", text: "Invitez votre équipe et créez vos sites et vos salles en quelques minutes." },
        { title: "Réservez depuis l'agenda", text: "Cliquez sur un créneau libre, choisissez le patient : le rendez-vous est confirmé." },
        { title: "Laissez les rappels faire le suivi", text: "Confirmations et rappels partent tout seuls, et vous voyez qui les a reçus." },
      ],
      faq: [
        { q: "Chaque dentiste peut-il ne voir que son planning ?", a: "Oui. Les rôles décident de ce que chacun voit et peut faire, et l'agenda se filtre par dentiste." },
        { q: "Que se passe-t-il quand un patient veut déplacer son rendez-vous ?", a: "Faites-le glisser vers le nouvel horaire ou utilisez Reporter. L'ancien rendez-vous reste marqué reporté et lié au nouveau, et le patient est prévenu." },
        { q: "Cela fonctionne-t-il avec plusieurs sites ?", a: "Oui. Chaque rendez-vous appartient à un site, et le personnel peut être limité à son site." },
        { q: "L'agenda existe-t-il en arabe ?", a: "Oui. Tout l'agenda fonctionne en arabe, en anglais et en français, de droite à gauche en arabe." },
      ],
    },
    "/features/dental-chart": {
      metaTitle: "Logiciel de schéma dentaire en ligne",
      metaDescription:
        "Enregistrez les dents absentes, les soins prévus et réalisés dent par dent sur un schéma dentaire en ligne, avec l'historique des soins, les radios et les documents dans le dossier patient. Essai gratuit de 14 jours.",
      eyebrow: "Schéma dentaire",
      h1: "Un schéma dentaire en ligne pour les soins prévus et faits, dent par dent",
      intro:
        "Marquez les dents absentes, planifiez les soins et enregistrez ce qui a été fait, dent par dent. Le schéma devient le plan de traitement, le devis et l'historique du patient, sans rien saisir deux fois.",
      points: [
        { title: "Dent par dent", text: "Cliquez sur une dent pour noter une dent absente, un soin prévu ou un soin réalisé. Une extraction marque la dent absente ; un implant ou un bridge la restaure." },
        { title: "Le plan est le devis", text: "Les soins prévus sur le schéma sont chiffrés dans le devis : plan de traitement et estimation ne peuvent jamais diverger." },
        { title: "Signé à la réalisation", text: "Marquer un soin réalisé demande le mot de passe du dentiste et enregistre qui, quand et sur quelle dent." },
        { title: "L'équipe et le labo sur chaque soin", text: "Voyez quels dentistes ont aidé, quel praticien extérieur est intervenu et où en est le cas de laboratoire." },
        { title: "Les fichiers dans le dossier patient", text: "Radios, empreintes numériques, photos et comptes rendus restent dans le dossier patient, ouverts seulement par le personnel autorisé." },
        { title: "Votre propre liste de soins", text: "Renommez, ajoutez ou masquez des soins selon votre cabinet ; les soins passés gardent le nom sous lequel ils ont été enregistrés." },
      ],
      steps: [
        { title: "Ouvrez le patient", text: "Retrouvez le patient et ouvrez son schéma, son historique et ses fichiers au même endroit." },
        { title: "Notez et planifiez", text: "Marquez les constats et les soins prévus sur chaque dent." },
        { title: "Enregistrez le soin, puis facturez", text: "Terminez le soin : il est prêt à facturer au prix du devis." },
      ],
      faq: [
        { q: "Peut-on voir les dents en 3D ?", a: "Oui. Le schéma comprend une vue 3D des dents et revient à un schéma à plat sur les ordinateurs qui ne l'affichent pas." },
        { q: "Peut-on annuler un soin réalisé ?", a: "Oui. Repasser en prévu l'annule, lui aussi signé et enregistré ; cela ne change jamais un prix ni une facture." },
        { q: "Qui peut voir les dossiers médicaux ?", a: "Seul le personnel dont le rôle comprend les dossiers médicaux. Les patients ne voient que les leurs." },
      ],
    },
    "/features/billing": {
      metaTitle: "Logiciel de facturation dentaire : devis, factures et paiements",
      metaDescription:
        "Chiffrez les plans de traitement, remettez au patient un devis clair, émettez des factures numérotées et enregistrez les paiements en espèces, par carte, virement ou chèque, les acomptes et les remboursements. Essai gratuit de 14 jours.",
      eyebrow: "Devis, factures et paiements",
      h1: "Devis, factures et reçus numérotés pour cabinets dentaires",
      intro:
        "Du plan de traitement au reçu, chaque montant vient d'un seul endroit. Chiffrez le plan, remettez le devis au patient, facturez les soins au fur et à mesure et encaissez les paiements, acomptes compris.",
      points: [
        { title: "Des devis issus du plan de traitement", text: "Chaque soin prévu reçoit son prix dans le devis. Remettez-le au patient, imprimez-le et notez le jour de son accord." },
        { title: "Factures et reçus numérotés", text: "Factures, reçus, remboursements et dépenses sont numérotés automatiquement, par année, sans trou ni doublon." },
        { title: "Acomptes et paiements échelonnés", text: "Encaissez en espèces, par carte, virement ou chèque, avant le soin si vous le souhaitez. Réglez plusieurs factures en un paiement ou étalez une facture sur plusieurs visites. Ce qui n'est pas utilisé reste en avance." },
        { title: "Remises et TVA", text: "Ajoutez une remise avec son motif et un taux de TVA au besoin ; les totaux se calculent toujours de la même façon." },
        { title: "Des corrections qui laissent une trace", text: "Remplacez ou annulez une facture au lieu de la modifier. Remboursements et annulations sont enregistrés avec leur auteur et leur motif." },
        { title: "Qui doit quoi", text: "Voyez les factures impayées, depuis combien de temps elles sont en retard et qui a une avance, pour tout le cabinet." },
      ],
      steps: [
        { title: "Chiffrez le plan", text: "Fixez le prix de chaque soin prévu et remettez le devis au patient." },
        { title: "Facturez les soins", text: "Transformez les soins réalisés en facture numérotée en quelques clics." },
        { title: "Encaissez", text: "Enregistrez le paiement : il règle d'abord les factures les plus anciennes et garde le reste en avance." },
      ],
      faq: [
        { q: "Un patient peut-il payer avant le soin ?", a: "Oui. Le paiement est gardé en avance et utilisé automatiquement à l'émission de la facture." },
        { q: "Et si une facture est fausse ?", a: "Remplacez-la : l'ancienne est annulée avec son motif, un nouveau numéro est émis, et l'argent déjà payé passe sur la nouvelle facture." },
        { q: "Quelle devise utilise-t-il ?", a: "Chaque cabinet choisit sa devise, et tous les montants s'y affichent." },
        { q: "Puis-je suivre aussi les dépenses du cabinet ?", a: "Oui. Factures fournisseurs, frais récurrents comme le loyer et leurs paiements se gèrent dans la page Dépenses." },
      ],
    },
    "/features/whatsapp-reminders": {
      metaTitle: "Rappels de rendez-vous WhatsApp pour cabinets dentaires",
      metaDescription:
        "Envoyez les rappels de rendez-vous, les confirmations, les rappels de factures impayées et les rappels de contrôle sur WhatsApp, depuis le numéro de votre cabinet, en arabe et en anglais. Essai gratuit de 14 jours.",
      eyebrow: "Rappels WhatsApp et e-mail",
      h1: "Des rappels de rendez-vous WhatsApp depuis le numéro de votre cabinet",
      intro:
        "Les patients lisent WhatsApp. Basmaflow envoie confirmations et rappels depuis le numéro WhatsApp Business de votre cabinet, dans la langue du patient, et vous montre ce qui a été remis et lu.",
      points: [
        { title: "Le numéro de votre cabinet", text: "Connectez votre numéro WhatsApp Business via la plateforme officielle de Meta. Les messages viennent de votre cabinet, pas d'un expéditeur partagé." },
        { title: "Les rappels dont un cabinet a besoin", text: "Confirmation de rendez-vous, rappel la veille ou le matin même, rappel de facture impayée, rappel de contrôle et journée de chaque dentiste." },
        { title: "Des textes en arabe et en anglais", text: "Rédigez votre texte ou partez du nôtre, avec un aperçu en direct, puis soumettez-le à WhatsApp en un clic." },
        { title: "Des rappels sur mesure, décrits avec vos mots", text: "Décrivez un rappel avec vos mots, par exemple « trois mois après chaque implant », et l'assistant le construit pour que vous le vérifiiez." },
        { title: "Remis, lu ou échoué", text: "Chaque message est enregistré avec son statut ; un message échoué peut être renvoyé ou le numéro corrigé." },
        { title: "L'e-mail aussi", text: "Chaque rappel peut partir par WhatsApp, par e-mail ou les deux, et le patient peut couper l'un ou l'autre." },
      ],
      steps: [
        { title: "Connectez votre numéro", text: "Un formulaire guidé reprend les trois valeurs que Meta vous donne." },
        { title: "Choisissez vos rappels", text: "Activez ceux que vous voulez et réglez quand ils partent." },
        { title: "Suivez leur envoi", text: "Chaque message dans le journal : envoyé, remis, lu." },
      ],
      faq: [
        { q: "Faut-il la plateforme WhatsApp Business ?", a: "Oui. Basmaflow utilise la plateforme officielle WhatsApp Business de Meta avec votre propre numéro, et le guide de configuration vous accompagne." },
        { q: "WhatsApp fait-il payer les messages ?", a: "Meta peut facturer les messages professionnels selon ses tarifs pour votre pays, sur votre compte Meta." },
        { q: "Les patients peuvent-ils ne plus recevoir de messages ?", a: "Oui. Chaque dossier patient a un interrupteur WhatsApp et un interrupteur e-mail." },
        { q: "Quelles langues sont prises en charge ?", a: "Les rappels se rédigent en arabe et en anglais ; le patient reçoit celui qui correspond à son dossier." },
      ],
    },
    "/features/lab-cases": {
      metaTitle: "Suivi des cas de laboratoire de prothèse dentaire",
      metaDescription:
        "Suivez chaque cas de laboratoire de la commande à la pose : dates de livraison, empreintes et photos, refaçons et envoi du cas au laboratoire par e-mail ou WhatsApp. Essai gratuit de 14 jours.",
      eyebrow: "Cas de laboratoire",
      h1: "Le suivi des cas de laboratoire, de la commande à la pose",
      intro:
        "Sachez où est chaque couronne, bridge ou aligneur. Basmaflow suit les cas de laboratoire étape par étape, garde les empreintes avec le cas et envoie au laboratoire tout ce qu'il lui faut.",
      points: [
        { title: "Commandé, au labo, revenu, posé", text: "Chaque cas passe par des étapes claires et datées, liées au patient et au soin sur le schéma." },
        { title: "Dates de livraison selon chaque labo", text: "Indiquez une fois le délai habituel de chaque laboratoire ; les nouveaux cas reçoivent leur date automatiquement." },
        { title: "Empreintes, photos et fichiers", text: "Joignez des empreintes STL, des photos, des PDF et des fichiers zip jusqu'à 50 Mo, conservés en privé avec le cas." },
        { title: "Envoyer au labo en une étape", text: "Envoyez le cas par e-mail ou WhatsApp avec ses détails et les liens vers ses fichiers, en désignant le patient par ses initiales." },
        { title: "Refaçons suivies", text: "Marquez une refaçon avec son motif et liez-la au cas d'origine." },
        { title: "Les coûts du labo à leur place", text: "Ce que facture le laboratoire est enregistré dans vos dépenses et masqué au personnel sans le droit de voir les prix." },
      ],
      steps: [
        { title: "Créez le cas depuis le schéma", text: "Démarrez un cas de laboratoire à partir du soin auquel il appartient." },
        { title: "Envoyez-le au labo", text: "Par e-mail ou WhatsApp, avec les fichiers en liens sécurisés." },
        { title: "Suivez-le jusqu'à la pose", text: "Notez son retour du labo et sa pose ; chaque étape est datée." },
      ],
      faq: [
        { q: "Le laboratoire a-t-il besoin d'un compte ?", a: "Non. Le laboratoire reçoit un e-mail ou un message WhatsApp avec les détails du cas et des liens sécurisés vers les fichiers." },
        { q: "Le nom du patient est-il envoyé au labo ?", a: "Non. Le message désigne le patient par ses initiales et le numéro du cas seulement." },
        { q: "Quels fichiers puis-je joindre ?", a: "Empreintes STL, PLY, OBJ, 3MF et DICOM, photos, PDF et fichiers zip, jusqu'à 50 Mo chacun." },
      ],
    },
    "/features/rooms": {
      metaTitle: "Gestion des salles et du flux patients en cabinet dentaire",
      metaDescription:
        "Voyez qui attend, qui est dans quelle salle avec quel dentiste et quel assistant, et combien de temps dure chaque visite, sur un tableau des salles en direct. Essai gratuit de 14 jours.",
      eyebrow: "Salles et flux patients",
      h1: "Un tableau des salles en direct : qui attend, et qui est dans quel fauteuil",
      intro:
        "Le tableau des salles suit chaque patient de son arrivée à la fin de la visite : salle d'attente, salle de soins, radio, retour au fauteuil. Toute l'équipe voit la même image en direct.",
      points: [
        { title: "Arrivée enregistrée en un clic", text: "Enregistrez l'arrivée des rendez-vous du jour en un clic, ou ajoutez un patient sans rendez-vous." },
        { title: "Une colonne par salle", text: "Attente, Salle 1, Radio, Salle 2 : passez le patient à la salle suivante avec son dentiste et son assistant." },
        { title: "Des minuteurs qui préviennent", text: "Une carte passe à l'ambre quand quelqu'un attend depuis plus de 15 minutes ou est en salle depuis plus de 30." },
        { title: "Aucune salle prise deux fois", text: "Déplacer un patient vers une salle occupée vous dit qui y est déjà." },
        { title: "La chronologie de chaque visite", text: "Chaque déplacement est enregistré : vous voyez combien de temps a duré chaque étape." },
        { title: "Les chiffres du jour", text: "En attente, en salle, terminés, avec l'attente moyenne et la durée moyenne des visites." },
      ],
      steps: [
        { title: "Créez vos salles", text: "Ajoutez vos salles de soins, de radio et de consultation pour chaque site." },
        { title: "Enregistrez les arrivées", text: "Depuis les rendez-vous du jour ou sans rendez-vous." },
        { title: "Passez-les de salle en salle", text: "Faites glisser la carte vers la salle suivante ; terminez la visite à leur départ." },
      ],
      faq: [
        { q: "Le tableau se met-il à jour tout seul ?", a: "Oui. Il s'actualise toutes les 15 secondes sur chaque écran." },
        { q: "Chaque site peut-il avoir ses salles ?", a: "Oui. Chaque site a ses salles et son tableau." },
        { q: "Que se passe-t-il à la fin de la visite ?", a: "Terminer la visite clôture le rendez-vous, et les chiffres du jour restent justes." },
      ],
    },
    "/features/branches-and-roles": {
      metaTitle: "Logiciel dentaire multi-sites avec rôles du personnel",
      metaDescription:
        "Gérez plusieurs sites de cabinet dentaire depuis un seul compte, avec des rôles et des droits pour dentistes, assistants et accueil, et un journal de chaque action sensible. Essai gratuit de 14 jours.",
      eyebrow: "Sites, rôles et sécurité",
      h1: "Plusieurs sites et des rôles pour le personnel, dans un seul compte",
      intro:
        "Ajoutez vos sites, invitez votre équipe et décidez précisément ce que chaque rôle peut voir et faire. Les actions sensibles demandent un mot de passe et sont inscrites dans un journal.",
      points: [
        { title: "Plusieurs sites", text: "Chaque site a son adresse, ses horaires et ses salles ; l'un d'eux est le site par défaut." },
        { title: "Des rôles à votre mesure", text: "Administrateur, dentiste, secrétaire et assistant sont prêts ; ajustez leurs droits ou créez vos propres rôles." },
        { title: "Personnel limité à son site", text: "Un réceptionniste peut être limité à un site et ne voir que ses rendez-vous et ses patients." },
        { title: "Les prix pour ceux qui y ont droit", text: "Coûts et prix restent masqués aux rôles sans le droit de voir les prix." },
        { title: "Actions sensibles signées", text: "Supprimer une facture ou annuler une facture déjà réglée demande le mot de passe d'un administrateur, et chaque action de ce type est enregistrée." },
        { title: "Les données de chaque cabinet séparées", text: "Les données de votre cabinet sont séparées de celles de tous les autres dans la base de données elle-même, et chaque connexion est chiffrée." },
      ],
      steps: [
        { title: "Ajoutez vos sites", text: "Nommez-les, fixez leurs horaires et choisissez le site par défaut." },
        { title: "Invitez votre équipe", text: "Chacun reçoit un e-mail pour choisir son mot de passe." },
        { title: "Ajustez chaque rôle", text: "Choisissez, droit par droit, ce que chaque rôle peut voir et faire." },
      ],
      faq: [
        { q: "Un dentiste peut-il travailler sans voir les prix ?", a: "Oui. Retirez le droit de voir les prix de son rôle et les montants lui sont masqués." },
        { q: "Que contient le journal ?", a: "Qui a fait quoi et quand : remboursements, annulations, suppressions, soins réalisés et changements de rôles." },
        { q: "Le personnel peut-il se connecter de partout ?", a: "Oui. Basmaflow fonctionne dans le navigateur sur ordinateur, tablette et téléphone, et chacun voit ce que son rôle permet." },
      ],
    },
    "/dental-software-lebanon": {
      metaTitle: "Logiciel de gestion de cabinet dentaire au Liban",
      metaDescription:
        "Basmaflow est un logiciel de gestion de cabinet dentaire conçu au Liban : rendez-vous, schéma dentaire, facturation dans votre devise et rappels WhatsApp, en arabe, anglais et français. Essai gratuit de 14 jours.",
      eyebrow: "Conçu au Liban",
      h1: "Un logiciel de cabinet dentaire conçu au Liban",
      intro:
        "Basmaflow est conçu au Liban. Les rappels partent sur WhatsApp, là où les patients lisent leurs messages ; l'accueil travaille en arabe, en anglais ou en français ; et devis et factures sont dans la devise de vos tarifs.",
      points: [
        { title: "Arabe, anglais et français", text: "Chaque écran dans les trois langues, avec un arabe correct de droite à gauche ; chaque membre de l'équipe choisit la sienne." },
        { title: "Les rappels sur WhatsApp", text: "Confirmations et rappels partent du numéro WhatsApp du cabinet, et les numéros libanais comme 03 123 456 sont compris tels qu'ils sont écrits." },
        { title: "Facturation dans votre devise", text: "Chiffrez et facturez dans la devise du cabinet, avec les acomptes, paiements échelonnés et avances sur lesquels comptent les cabinets au Liban." },
        { title: "Abonnement payable localement", text: "Payez par virement, Whish, OMT ou en espèces ; le paiement par carte en ligne arrive bientôt." },
        { title: "Hébergé dans l'UE", text: "Vos données sont stockées dans l'Union européenne, à courte distance du Liban, et chaque connexion est chiffrée." },
        { title: "Une assistance dans votre langue", text: "Notre équipe vous aide à démarrer et répond en arabe, en anglais ou en français." },
      ],
      steps: [
        { title: "Lancez l'essai gratuit", text: "Inscrivez votre cabinet en deux minutes, sans carte." },
        { title: "Ajoutez votre équipe et vos soins", text: "Invitez vos dentistes et votre personnel et ajustez la liste des soins." },
        { title: "Connectez WhatsApp", text: "Reliez le numéro du cabinet et activez les rappels voulus." },
      ],
      faq: [
        { q: "Cela fonctionne-t-il avec les numéros libanais ?", a: "Oui. Les numéros comme 03 123 456 ou +961 3 123 456 sont reconnus et envoyés correctement à WhatsApp." },
        { q: "Puis-je facturer en dollars américains ?", a: "Oui. Chaque cabinet choisit sa devise." },
        { q: "Comment payer Basmaflow au Liban ?", a: "Par virement, Whish, OMT ou en espèces. Les paramètres de votre cabinet indiquent son abonnement et comment le renouveler." },
        { q: "Y a-t-il un essai gratuit ?", a: "Oui. Chaque nouveau cabinet a 14 jours gratuits, avec toutes les fonctionnalités et sans carte." },
      ],
    },
    "/compare/excel": {
      metaTitle: "Logiciel de cabinet dentaire ou Excel et papier ?",
      metaDescription:
        "Votre cabinet dentaire tourne encore sur papier, Excel ou un cahier ? Voyez ce qui change avec un logiciel de gestion : aucun double rendez-vous, rappels automatiques, factures numérotées et historique complet.",
      eyebrow: "Basmaflow ou Excel et papier",
      h1: "Passer du papier ou d'Excel à un logiciel de cabinet dentaire",
      intro:
        "Cahiers et tableurs fonctionnent tant que le cabinet est calme. Ensuite les rendez-vous se chevauchent, les rappels sont oubliés et personne ne sait qui a payé quoi. Voici la différence, côte à côte.",
      table: {
        head: ["", "Papier ou Excel", "Basmaflow"],
        rows: [
          ["Rendez-vous", "Chevauchements découverts à l'arrivée du patient", "Un dentiste, un créneau : les chevauchements sont refusés à la réservation"],
          ["Rappels", "Des appels, quand quelqu'un y pense", "Rappels WhatsApp et e-mail envoyés tout seuls"],
          ["Historique des soins", "Éparpillé entre fichiers et cahiers", "Dent par dent sur le schéma du patient"],
          ["Devis et factures", "Tapés à la main ; numéros répétés ou oubliés", "Numérotés automatiquement ; chaque montant vient d'un seul endroit"],
          ["Qui doit quoi", "Calculé en fin de mois", "Impayés et retards en direct, pour tout le cabinet"],
          ["Plusieurs personnes à la fois", "Un fichier ouvert à la fois, des copies partout", "Toute l'équipe à la fois, chacun avec ses droits"],
          ["Qui a changé quoi", "Personne ne sait", "Actions sensibles enregistrées avec le nom et l'heure"],
          ["Hors du cabinet", "Seulement sur l'ordinateur du cabinet", "Depuis n'importe quel navigateur, sur ordinateur, tablette ou téléphone"],
        ],
      },
      points: [
        { title: "Aucune installation", text: "Basmaflow fonctionne dans le navigateur ; rien à installer ni à sauvegarder sur l'ordinateur du cabinet." },
        { title: "Votre équipe l'apprend vite", text: "Un écran par tâche : l'agenda réserve, le schéma planifie, la facturation facture, les paiements encaissent." },
        { title: "L'impression reste possible", text: "Devis, factures et reçus s'impriment proprement pour les patients qui veulent du papier." },
      ],
      steps: [
        { title: "Lancez l'essai gratuit", text: "14 jours avec toutes les fonctionnalités, sans carte." },
        { title: "Ajoutez les patients au fil de l'eau", text: "La plupart des cabinets ajoutent d'abord les patients du jour, puis les autres à leur visite." },
        { title: "Activez les rappels", text: "Dès la première semaine, les patients reçoivent confirmations et rappels sur WhatsApp." },
      ],
      faq: [
        { q: "Passer d'Excel est-il difficile ?", a: "Non. Vous pouvez commencer le jour même : ajoutez les patients à leur arrivée, l'agenda et la facturation prennent le relais." },
        { q: "Puis-je encore imprimer ?", a: "Oui. Devis, factures et reçus s'impriment avec les coordonnées de votre cabinet." },
        { q: "Combien ça coûte ?", a: "Chaque cabinet commence par un essai gratuit de 14 jours. Les formules sont affichées sur basmaflow.com et dans les paramètres de votre cabinet." },
      ],
    },
  },
};
