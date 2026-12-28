import type { Dict } from './types';

/** French (fr). Product, service and acronym names stay as-is. */
export const fr: Dict = {
  'common.skipToContent': 'Aller au contenu',
  'common.language': 'Langue',
  'common.changeLanguage': 'Changer de langue',

  'nav.architecture': 'Architecture',
  'nav.architectureDesc': 'Les trois niveaux et les services AWS',
  'nav.features': 'Fonctionnalités',
  'nav.featuresDesc': 'Métriques, topologie, modules et coûts',
  'nav.how': 'Comment ça marche',
  'nav.howDesc': 'Connecter un rôle AWS en lecture seule en quatre étapes',
  'nav.security': 'Sécurité',
  'nav.securityDesc': 'External ID, moindre privilège, aucune clé stockée',
  'nav.faq': 'FAQ',
  'nav.faqDesc': 'Réponses aux questions que l’on nous pose',
  'nav.manual': 'Manuel d’utilisation',
  'nav.manualDesc': 'Guide pas à pas de chaque partie de la console',
  'nav.landingLabel': 'Accueil',
  'nav.mobileLabel': 'Accueil, mobile',

  'header.signIn': 'Se connecter',
  'header.getStarted': 'Commencer',
  'header.openConsole': 'Ouvrir la console',
  'header.account': 'Compte',
  'header.openMenu': 'Ouvrir le menu',
  'header.closeMenu': 'Fermer le menu',
  'header.openMenuTooltip': 'Ouvrir le menu de navigation',
  'header.closeMenuTooltip': 'Fermer le menu de navigation',

  'hero.badge': 'Observabilité trois niveaux sur AWS',
  'hero.title': 'Une façon plus claire d’exploiter votre pile AWS à trois niveaux.',
  'hero.subtitle':
    'Métriques, topologie, modules Terraform, différences entre environnements et coûts dans une seule console en lecture seule. Connectez votre propre compte avec un External ID : aucune clé d’accès, aucun accès en écriture, révoquez à tout moment.',
  'hero.signedInAs': 'Connecté en tant que',
  'hero.openConsole': 'Ouvrir la console',
  'hero.connectAws': 'Connecter votre compte AWS',
  'hero.createAccount': 'Créer votre compte',
  'hero.signInConsole': 'Se connecter à la console',
  'hero.trustNoCard': 'Sans carte bancaire',
  'hero.trustReadOnly': 'Rôle AWS en lecture seule (External ID)',
  'hero.trustRevoke': 'Révoquez l’accès à tout moment',
  'hero.readManual': 'Lire le manuel d’utilisation',

  'explorer.kicker': 'La pile sur laquelle tourne cette console',
  'explorer.hint': 'Choisissez une étape à examiner',
  'explorer.groupLabel': 'Étapes de l’architecture',
  'explorer.footnote':
    'Chaque étape est dessinée à partir de vos propres ressources AWS une fois connecté. D’ici là, la console affiche un état vide honnête, jamais des chiffres inventés.',
  'explorer.tier.presentation': 'Niveau de présentation',
  'explorer.tier.application': 'Niveau applicatif',
  'explorer.tier.data': 'Niveau de données',
  'explorer.route53.blurb':
    'Le routage par latence et les contrôles de santé résolvent le nom d’hôte avant qu’une requête n’atteigne une instance.',
  'explorer.cloudfront.blurb':
    'Le CDN termine TLS en périphérie et garde les ressources statiques en cache près du visiteur.',
  'explorer.alb.blurb':
    'Le routage de niveau 7 répartit le trafic entre des cibles saines et gère le groupe de sécurité entrant.',
  'explorer.asg.blurb':
    'Le groupe Auto Scaling ajoute ou retire des instances selon les métriques CloudWatch et l’état des cibles.',
  'explorer.rds.blurb':
    'Une base de données Multi-AZ conserve l’état, la pression des connexions étant affichée à côté du CPU et de la latence.',

  'services.kicker': 'Les services AWS, expliqués au même endroit',

  'facts.readOnly': 'Lecture seule',
  'facts.tiersValue': '3 niveaux',
  'facts.keysLabel': 'Clés AWS de longue durée stockées',
  'facts.iamLabel': 'Politique IAM par conception',
  'facts.tiersLabel': 'Présentation, applicatif, données',
  'facts.refreshLabel': 'Actualisation tant que l’onglet est visible',

  'tiers.heading': 'Les trois niveaux, une console',
  'tiers.subtitle': 'Présentation, applicatif et données : chacun avec les métriques et le Terraform qui le décrivent.',
  'tiers.presentation.title': 'Couche périphérie et web',
  'tiers.presentation.body':
    'Route 53, CloudFront et l’Application Load Balancer, présentés comme une topologie déplaçable que vous pouvez recouper avec le Terraform qui la construit.',
  'tiers.application.title': 'Couche de calcul',
  'tiers.application.body':
    'Groupes Auto Scaling et leurs instances, avec les métriques CloudWatch de CPU, de requêtes et d’erreurs pour la période choisie.',
  'tiers.data.title': 'Couche de base de données',
  'tiers.data.body':
    'Instances RDS / Aurora et pression des connexions, avec des données describe issues directement de votre compte, jamais un substitut.',

  'cap.metrics.title': 'Tableau de bord des métriques en direct',
  'cap.metrics.body':
    'CPU, requêtes, latence, taux d’erreur et connexions RDS, lus depuis CloudWatch pour la plage choisie.',
  'cap.topology.title': 'Topologie issue de vos ressources',
  'cap.topology.body':
    'Un schéma construit à partir de l’état Terraform réel ou d’appels describe AWS : Route 53 → CloudFront → ALB → ASG → RDS.',
  'cap.modules.title': 'Explorateur de modules Terraform',
  'cap.modules.body': 'Importez votre module .tf et parcourez entrées, sorties et dépendances avec du HCL coloré.',
  'cap.diff.title': 'Comparaison d’environnements',
  'cap.diff.body':
    'Comparez deux environnements importés ou connectés côte à côte et ne voyez que les différences qui comptent.',
  'cap.sandbox.title': 'Bac à sable API',
  'cap.sandbox.body':
    'Envoyez de vraies requêtes via un proxy côté serveur et conservez l’historique exact de vos appels.',
  'cap.cost.title': 'Coûts via Cost Explorer',
  'cap.cost.body':
    'Les dépenses et les prévisions sont lues depuis l’API AWS Cost Explorer lorsque le rôle en lecture seule l’inclut.',

  'how.heading': 'Connectez votre compte AWS en quatre étapes',
  'how.subtitle':
    'Vous gardez les clés ; la console obtient une vue révocable en lecture seule. Toute la procédure est volontairement simple et vérifiable.',
  'step.1.title': 'Créez votre compte',
  'step.1.body': 'Créez un compte avec votre e-mail. Aucune information AWS n’est encore nécessaire.',
  'step.2.title': 'Copiez votre External ID',
  'step.2.body': 'La console génère un identifiant unique à coller dans la politique de confiance du rôle.',
  'step.3.title': 'Créez le rôle en lecture seule',
  'step.3.body':
    'Utilisez le lien de création rapide CloudFormation ou l’extrait Terraform : accès en lecture uniquement.',
  'step.4.title': 'Vérifiez et passez en production',
  'step.4.body': 'Collez l’ARN du rôle ; la console exécute un vrai sts:AssumeRole avant d’afficher la moindre donnée.',
  'how.trust1': 'sts:AssumeRole avec une condition ExternalId',
  'how.trust2': 'CloudWatch, describe EC2/ASG/ELB/RDS et lecture Cost Explorer',
  'how.trust3': 'Identifiants à durée limitée conservés côté serveur uniquement',

  'security.badge': 'Modèle de sécurité',
  'security.heading': 'Conçue pour recevoir une clé en lecture seule',
  'security.subtitle':
    'La console est conçue pour que le pire des cas reste inoffensif. Le moindre privilège n’est pas un slogan : c’est la politique de confiance.',
  'security.keys.title': 'Aucune clé d’accès, jamais',
  'security.keys.body':
    'Vous créez un rôle qui fait confiance au compte de l’application. Vos clés de longue durée ne sont jamais demandées ni stockées.',
  'security.externalId.title': 'Liaison par External ID',
  'security.externalId.body':
    'Un External ID par utilisateur est imposé dans la politique de confiance, ce qui ferme la faille du « confused deputy ».',
  'security.readonly.title': 'Lecture seule par conception',
  'security.readonly.body':
    'La politique n’accorde que des actions describe et de lecture : aucune création, mise à jour ou suppression n’est possible.',
  'security.shortLived.title': 'Identifiants à durée limitée',
  'security.shortLived.body':
    'Les sessions AssumeRole sont conservées côté serveur, limitées à votre compte, et supprimées à l’expiration.',
  'security.policyNote': 'Plus une politique en lecture seule : CloudWatch, describe EC2/ASG/ELB/RDS et lecture Cost Explorer.',

  'faq.heading': 'Les questions que l’on nous pose vraiment',
  'faq.q1': 'Demandez-vous mes clés d’accès AWS ?',
  'faq.a1':
    'Jamais. Vous créez un rôle IAM en lecture seule qui fait confiance au compte de l’application avec un External ID unique. La console ne reçoit que des identifiants assumés à durée limitée, conservés côté serveur.',
  'faq.q2': 'Que peut lire la console ?',
  'faq.a2':
    'Les métriques CloudWatch, les appels describe pour EC2, Auto Scaling, Elastic Load Balancing et RDS, ainsi que Cost Explorer. La politique ne contient aucune action d’écriture.',
  'faq.q3': 'Que vois-je avant de connecter un compte ?',
  'faq.a3':
    'Un état vide honnête sur chaque écran, avec une action claire pour connecter AWS ou importer des fichiers Terraform. Aucune métrique, aucun journal ni coût inventé n’est jamais affiché.',
  'faq.q4': 'Comment révoquer l’accès ?',
  'faq.a4':
    'Supprimez le rôle ou retirez la relation de confiance. Il n’y a rien à désinstaller et aucun agent ne s’exécute dans votre compte.',
  'faq.q5': 'Est-ce que ça marche sur téléphone ?',
  'faq.a5':
    'Oui. Chaque page est conçue pour fonctionner d’un pliable de 320 px à un écran 4K, sans défilement horizontal.',

  'cta.heading': 'Prêt à le voir avec vos propres données ?',
  'cta.subtitle': 'Créez un compte, connectez un rôle en lecture seule, et la console se remplit depuis votre vrai compte AWS.',
  'cta.createAccount': 'Créer votre compte',
  'cta.github': 'Voir le code sur GitHub',

  'footer.brand': 'Three-Tier Console',
  'footer.tagline': 'Une console ouverte et en lecture seule pour les architectures AWS à trois niveaux. Licence MIT.',
  'footer.product': 'Produit',
  'footer.account': 'Compte',
  'footer.resources': 'Ressources',
  'footer.openConsole': 'Ouvrir la console',
  'footer.accountSettings': 'Paramètres du compte',
  'footer.signIn': 'Se connecter',
  'footer.createAccount': 'Créer un compte',
  'footer.resetPassword': 'Réinitialiser le mot de passe',
  'footer.github': 'Dépôt GitHub',
  'footer.awsSetup': 'Guide de configuration AWS',
  'footer.manual': 'Manuel d’utilisation',
  'footer.legal': 'Non affiliée à Amazon Web Services. AWS et les noms de services sont des marques d’Amazon.com, Inc.',

  'cookie.title': 'Cookies sur ce site',
  'cookie.body':
    'Nous utilisons des cookies essentiels pour vous garder connecté et mémoriser votre thème. Aucune publicité ni suivi tiers.',
  'cookie.manualLink': 'Lire le manuel d’utilisation',
  'cookie.accept': 'Tout accepter',
  'cookie.decline': 'Refuser',

  'auth.backTooltip': 'Retour à la page d’accueil',
  'auth.back': 'Retour à l’accueil',
  'auth.email': 'E-mail',
  'auth.password': 'Mot de passe',
  'auth.emailPlaceholder': 'you@company.com',

  'login.title': 'Se connecter',
  'login.subtitle': 'Accédez à la console, connectez votre compte AWS et gérez vos paramètres.',
  'login.newHere': 'Nouveau ici ?',
  'login.createAccount': 'Créer un compte',
  'login.forgot': 'Mot de passe oublié ?',
  'login.remember': 'Se souvenir de moi',
  'login.rememberTooltip': 'Vous garde connecté sur cet appareil',
  'login.rememberAria': 'Se souvenir de moi sur cet appareil',
  'login.submit': 'Se connecter',
  'login.signingIn': 'Connexion…',
  'login.tryAgainIn': 'Réessayez dans {seconds} s',
  'login.passwordPlaceholder': 'Votre mot de passe',
  'login.welcomeBack': 'Bon retour',
  'login.errorGeneric': 'Échec de la connexion',
  'login.fixFields': 'Veuillez corriger les champs en surbrillance.',
  'login.retryHint': 'Vous pourrez réessayer dans {seconds} s.',
  'login.unverified': 'Nous n’avons pas pu vérifier cet envoi. Veuillez réessayer.',

  'signup.title': 'Créez votre compte',
  'signup.subtitle': 'Gratuit pour commencer. Connectez un rôle AWS en lecture seule quand vous voulez.',
  'signup.haveAccount': 'Vous avez déjà un compte ?',
  'signup.signIn': 'Se connecter',
  'signup.fullName': 'Nom complet',
  'signup.confirmPassword': 'Confirmer le mot de passe',
  'signup.passwordsMatch': 'Les mots de passe correspondent',
  'signup.agree': 'J’accepte les {terms} et la {privacy}.',
  'signup.terms': 'Conditions d’utilisation',
  'signup.privacy': 'Politique de confidentialité',
  'signup.agreeAria': 'Accepter les Conditions d’utilisation et la Politique de confidentialité',
  'signup.agreeTooltip': 'Obligatoire avant de créer un compte',
  'signup.submit': 'Créer un compte',
  'signup.creating': 'Création du compte…',
  'signup.termsRequired': 'Veuillez accepter les conditions pour continuer',
  'signup.namePlaceholder': 'Ada Lovelace',
  'signup.passwordPlaceholder': 'Au moins 8 caractères',
  'signup.confirmPlaceholder': 'Répétez votre mot de passe',
  'signup.createdVerify': 'Compte créé - consultez votre boîte de réception',
  'signup.createdVerifyDesc': 'Vérifiez votre e-mail, puis connectez votre compte AWS.',
  'signup.created': 'Compte créé',
  'signup.createdDesc': 'Étape suivante : connectez votre compte AWS.',
  'signup.errorGeneric': 'Échec de l’inscription',
  'signup.unverified': 'Nous n’avons pas pu vérifier cet envoi. Veuillez réessayer.',

  'forgot.title': 'Mot de passe oublié ?',
  'forgot.subtitle': 'Saisissez votre e-mail et nous vous enverrons un lien de réinitialisation sécurisé.',
  'forgot.send': 'Envoyer le lien',
  'forgot.sentTitle': 'Consultez votre boîte de réception',
  'forgot.sentSubtitle': 'Si cette adresse a un compte, le lien est en route.',
  'forgot.sentBody': 'Nous avons envoyé un lien de réinitialisation à {email}.',
  'forgot.demoNote': ' (Mode démo : aucun e-mail n’est réellement envoyé.)',
  'forgot.backToSignIn': 'Retour à la connexion',
  'forgot.errorGeneric': 'Impossible d’envoyer l’e-mail de réinitialisation',

  'reset.title': 'Définir un nouveau mot de passe',
  'reset.subtitle': 'Choisissez un mot de passe fort que vous n’avez jamais utilisé.',
  'reset.newPassword': 'Nouveau mot de passe',
  'reset.confirmPassword': 'Confirmer le mot de passe',
  'reset.update': 'Mettre à jour le mot de passe',
  'reset.updating': 'Mise à jour…',
  'reset.invalid':
    'Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau depuis la page de connexion.',
  'reset.success': 'Mot de passe mis à jour',
  'reset.errorGeneric': 'Impossible de mettre à jour le mot de passe',
  'reset.passwordPlaceholder': 'Au moins 8 caractères',
  'reset.confirmPlaceholder': 'Répétez votre mot de passe',

  'verify.title': 'Vérifiez votre e-mail',
  'verify.subtitle': 'Une étape rapide pour débloquer le tableau de bord.',
  'verify.bodyWithEmail':
    'Nous avons envoyé un lien de vérification à {email}. Ouvrez-le dans ce navigateur pour terminer l’inscription.',
  'verify.bodyNoEmail':
    'Nous avons envoyé un lien de vérification. Ouvrez-le dans ce navigateur pour terminer l’inscription.',
  'verify.demoNote': 'Mode démo : aucun e-mail n’est réellement envoyé - vous pouvez déjà continuer.',
  'verify.checkSpam': 'Rien reçu ? Vérifiez les spams ou renvoyez ci-dessous.',
  'verify.resend': 'Renvoyer l’e-mail',
  'verify.resending': 'Renvoi…',
  'verify.sent': 'E-mail de vérification envoyé',
  'verify.continue': 'Continuer vers le tableau de bord',
  'verify.errorGeneric': 'Impossible de renvoyer l’e-mail',

  'demo.title': 'Comptes locaux uniquement.',
  'demo.body':
    'Supabase n’est pas configuré, les comptes sont donc stockés uniquement dans ce navigateur. Définissez {url} et {key} pour activer les vrais flux d’e-mail et de réinitialisation de mot de passe.',

  'magic.tooltip': 'Connectez-vous avec un lien à usage unique au lieu d’un mot de passe',
  'magic.open': 'Envoyez-moi un lien de connexion',
  'magic.emailLabel': 'E-mail du lien de connexion',
  'magic.send': 'Envoyer le lien',
  'magic.sending': 'Envoi…',
  'magic.sentTitle': 'Consultez votre boîte de réception',
  'magic.sentBody':
    'Si un compte existe pour {email}, un lien de connexion est en route. Le lien expire bientôt, utilisez-le vite.',
  'magic.errorGeneric': 'Impossible d’envoyer le lien',

  'notFound.title': 'Page introuvable',
  'notFound.body':
    'La page que vous cherchez n’existe pas ou a peut-être été déplacée. Revenez à la page d’accueil ou connectez-vous pour accéder à la console.',
  'notFound.home': 'Retour à l’accueil',
  'notFound.signIn': 'Se connecter',

  'doc.landing': 'Console AWS à trois niveaux - comprenez et exploitez votre architecture',
  'doc.login': 'Se connecter · Three-Tier Console',
  'doc.signup': 'Créer un compte · Three-Tier Console',
  'doc.forgot': 'Réinitialiser le mot de passe · Three-Tier Console',
  'doc.reset': 'Nouveau mot de passe · Three-Tier Console',
  'doc.verify': 'Vérifiez votre e-mail · Three-Tier Console',
  'doc.notFound': 'Page introuvable · Three-Tier Console',
};
