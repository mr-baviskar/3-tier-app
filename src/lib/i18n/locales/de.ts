import type { Dict } from './types';

/** German (de). Product, service and acronym names stay as-is. */
export const de: Dict = {
  'common.skipToContent': 'Zum Inhalt springen',
  'common.language': 'Sprache',
  'common.changeLanguage': 'Sprache ändern',

  'nav.architecture': 'Architektur',
  'nav.architectureDesc': 'Die drei Schichten und die AWS-Dienste',
  'nav.features': 'Funktionen',
  'nav.featuresDesc': 'Metriken, Topologie, Module und Kosten',
  'nav.how': 'So funktioniert es',
  'nav.howDesc': 'Verbinden Sie eine schreibgeschützte AWS-Rolle in vier Schritten',
  'nav.security': 'Sicherheit',
  'nav.securityDesc': 'External ID, geringste Rechte, keine gespeicherten Schlüssel',
  'nav.faq': 'FAQ',
  'nav.faqDesc': 'Antworten auf die Fragen, die gestellt werden',
  'nav.manual': 'Benutzerhandbuch',
  'nav.manualDesc': 'Schritt-für-Schritt-Anleitung zu jedem Teil der Konsole',
  'nav.landingLabel': 'Startseite',
  'nav.mobileLabel': 'Startseite, mobil',

  'header.signIn': 'Anmelden',
  'header.getStarted': 'Loslegen',
  'header.openConsole': 'Konsole öffnen',
  'header.account': 'Konto',
  'header.openMenu': 'Menü öffnen',
  'header.closeMenu': 'Menü schließen',
  'header.openMenuTooltip': 'Navigationsmenü öffnen',
  'header.closeMenuTooltip': 'Navigationsmenü schließen',

  'hero.badge': 'Drei-Schichten-Observability auf AWS',
  'hero.title': 'Ein klareres Vorgehen für Ihren AWS-Stack mit drei Schichten.',
  'hero.subtitle':
    'Metriken, Topologie, Terraform-Module, Umgebungsvergleiche und Kosten in einer einzigen schreibgeschützten Konsole. Verbinden Sie Ihr eigenes Konto mit einer External ID - keine Zugriffsschlüssel, keine Schreibrechte, jederzeit widerrufbar.',
  'hero.signedInAs': 'Angemeldet als',
  'hero.openConsole': 'Konsole öffnen',
  'hero.connectAws': 'AWS-Konto verbinden',
  'hero.createAccount': 'Konto erstellen',
  'hero.signInConsole': 'In der Konsole anmelden',
  'hero.trustNoCard': 'Keine Kreditkarte',
  'hero.trustReadOnly': 'Schreibgeschützte AWS-Rolle (External ID)',
  'hero.trustRevoke': 'Zugriff jederzeit widerrufen',
  'hero.readManual': 'Benutzerhandbuch lesen',

  'explorer.kicker': 'Der Stack, auf dem diese Konsole läuft',
  'explorer.hint': 'Wählen Sie eine Stufe zum Prüfen',
  'explorer.groupLabel': 'Architekturstufen',
  'explorer.footnote':
    'Jede Stufe wird nach dem Verbinden aus Ihren eigenen AWS-Ressourcen gezeichnet. Bis dahin zeigt die Konsole einen ehrlichen leeren Zustand - nie erfundene Zahlen.',
  'explorer.tier.presentation': 'Präsentationsschicht',
  'explorer.tier.application': 'Anwendungsschicht',
  'explorer.tier.data': 'Datenschicht',
  'explorer.route53.blurb':
    'Latenzbasiertes Routing und Health-Checks lösen den Hostnamen auf, bevor eine Anfrage eine Instanz erreicht.',
  'explorer.cloudfront.blurb': 'Das CDN beendet TLS am Edge und hält statische Dateien nahe beim Besucher im Cache.',
  'explorer.alb.blurb':
    'Layer-7-Routing verteilt den Datenverkehr auf gesunde Ziele und verwaltet die eingehende Sicherheitsgruppe.',
  'explorer.asg.blurb':
    'Die Auto-Scaling-Gruppe fügt Instanzen anhand von CloudWatch-Metriken und Zielzustand hinzu oder entfernt sie.',
  'explorer.rds.blurb':
    'Eine Multi-AZ-Datenbank hält den Zustand, wobei der Verbindungsdruck neben CPU und Latenz angezeigt wird.',

  'services.kicker': 'Die AWS-Dienste, an einem Ort erklärt',

  'facts.readOnly': 'Schreibgeschützt',
  'facts.tiersValue': '3 Schichten',
  'facts.keysLabel': 'Gespeicherte langlebige AWS-Schlüssel',
  'facts.iamLabel': 'IAM-Richtlinie durch Konstruktion',
  'facts.tiersLabel': 'Präsentation, Anwendung, Daten',
  'facts.refreshLabel': 'Aktualisierung, solange der Tab sichtbar ist',

  'tiers.heading': 'Die drei Schichten, eine Konsole',
  'tiers.subtitle': 'Präsentation, Anwendung und Daten - jeweils mit den Metriken und dem Terraform, die sie beschreiben.',
  'tiers.presentation.title': 'Edge- und Web-Schicht',
  'tiers.presentation.body':
    'Route 53, CloudFront und der Application Load Balancer, dargestellt als verschiebbare Topologie, die Sie mit dem Terraform abgleichen können, das sie aufbaut.',
  'tiers.application.title': 'Compute-Schicht',
  'tiers.application.body':
    'Auto-Scaling-Gruppen und ihre Instanzen, mit CloudWatch-Metriken für CPU, Anfragen und Fehler im gewählten Zeitfenster.',
  'tiers.data.title': 'Datenbankschicht',
  'tiers.data.body':
    'RDS-/Aurora-Instanzen und Verbindungsdruck, mit describe-Daten direkt aus Ihrem Konto - niemals ein Platzhalter.',

  'cap.metrics.title': 'Live-Metrik-Dashboard',
  'cap.metrics.body':
    'CPU, Anfragen, Latenz, Fehlerrate und RDS-Verbindungen, aus CloudWatch für den gewählten Zeitraum gelesen.',
  'cap.topology.title': 'Topologie aus Ihren Ressourcen',
  'cap.topology.body':
    'Ein Diagramm aus echtem Terraform-Zustand oder AWS-describe-Aufrufen: Route 53 → CloudFront → ALB → ASG → RDS.',
  'cap.modules.title': 'Terraform-Modul-Explorer',
  'cap.modules.body':
    'Laden Sie Ihr .tf-Modul hoch und durchsuchen Sie Eingaben, Ausgaben und Abhängigkeiten mit syntaxhervorgehobenem HCL.',
  'cap.diff.title': 'Umgebungsvergleich',
  'cap.diff.body':
    'Vergleichen Sie zwei hochgeladene oder verbundene Umgebungen nebeneinander und sehen Sie nur die wichtigen Unterschiede.',
  'cap.sandbox.title': 'API-Sandbox',
  'cap.sandbox.body':
    'Senden Sie echte Anfragen über einen serverseitigen Proxy und behalten Sie den genauen Verlauf Ihrer Aufrufe.',
  'cap.cost.title': 'Kosten aus Cost Explorer',
  'cap.cost.body':
    'Ausgaben und Prognose werden aus der AWS Cost Explorer API gelesen, wenn die schreibgeschützte Rolle sie enthält.',

  'how.heading': 'Verbinden Sie Ihr AWS-Konto in vier Schritten',
  'how.subtitle':
    'Sie behalten die Schlüssel; die Konsole erhält eine widerrufbare, schreibgeschützte Sicht. Der gesamte Ablauf ist bewusst einfach und überprüfbar.',
  'step.1.title': 'Konto erstellen',
  'step.1.body': 'Erstellen Sie ein Konto mit Ihrer E-Mail. AWS-Daten sind noch nicht nötig.',
  'step.2.title': 'External ID kopieren',
  'step.2.body': 'Die Konsole erzeugt eine eindeutige ID, die Sie in die Vertrauensrichtlinie der Rolle einfügen.',
  'step.3.title': 'Schreibgeschützte Rolle erstellen',
  'step.3.body': 'Nutzen Sie den CloudFormation-Schnellerstellungs-Link oder das Terraform-Snippet - nur Lesezugriff.',
  'step.4.title': 'Prüfen und live gehen',
  'step.4.body':
    'Fügen Sie die Rollen-ARN ein; die Konsole führt ein echtes sts:AssumeRole aus, bevor Daten angezeigt werden.',
  'how.trust1': 'sts:AssumeRole mit einer ExternalId-Bedingung',
  'how.trust2': 'CloudWatch, EC2/ASG/ELB/RDS describe und Cost-Explorer-Lesezugriff',
  'how.trust3': 'Kurzlebige Anmeldedaten nur serverseitig',

  'security.badge': 'Sicherheitsmodell',
  'security.heading': 'Gebaut, um einen schreibgeschützten Schlüssel zu erhalten',
  'security.subtitle':
    'Die Konsole ist so gestaltet, dass selbst der schlimmste Fall harmlos bleibt. Geringste Rechte sind hier kein Slogan - das ist die Vertrauensrichtlinie.',
  'security.keys.title': 'Niemals Zugriffsschlüssel',
  'security.keys.body':
    'Sie erstellen eine Rolle, die dem App-Konto vertraut. Ihre langlebigen Schlüssel werden nie verlangt oder gespeichert.',
  'security.externalId.title': 'Bindung über External ID',
  'security.externalId.body':
    'Eine External ID pro Nutzer wird in der Vertrauensrichtlinie erzwungen, was die Confused-Deputy-Lücke schließt.',
  'security.readonly.title': 'Schreibgeschützt durch Konstruktion',
  'security.readonly.body':
    'Die Richtlinie erteilt nur describe- und Leseaktionen - Erstellen, Ändern oder Löschen ist unmöglich.',
  'security.shortLived.title': 'Kurzlebige Anmeldedaten',
  'security.shortLived.body':
    'AssumeRole-Sitzungen werden serverseitig gehalten, auf Ihr Konto beschränkt und beim Ablaufen verworfen.',
  'security.policyNote': 'Dazu eine schreibgeschützte Richtlinie: CloudWatch, EC2/ASG/ELB/RDS describe und Cost-Explorer-Lesezugriff.',

  'faq.heading': 'Fragen, die wirklich gestellt werden',
  'faq.q1': 'Fragen Sie nach meinen AWS-Zugriffsschlüsseln?',
  'faq.a1':
    'Niemals. Sie erstellen eine schreibgeschützte IAM-Rolle, die dem App-Konto mit einer eindeutigen External ID vertraut. Die Konsole erhält nur kurzlebige, angenommene Anmeldedaten, und diese bleiben serverseitig.',
  'faq.q2': 'Was kann die Konsole lesen?',
  'faq.a2':
    'CloudWatch-Metriken, describe-Aufrufe für EC2, Auto Scaling, Elastic Load Balancing und RDS sowie Cost Explorer. In der Richtlinie gibt es überhaupt keine Schreibaktionen.',
  'faq.q3': 'Was sehe ich, bevor ich ein Konto verbinde?',
  'faq.a3':
    'Einen ehrlichen leeren Zustand auf jedem Bildschirm, mit einer klaren Aktion zum Verbinden von AWS oder Hochladen von Terraform-Dateien. Es werden nie erfundene Metriken, Logs oder Kosten angezeigt.',
  'faq.q4': 'Wie widerrufe ich den Zugriff?',
  'faq.a4':
    'Löschen Sie die Rolle oder entfernen Sie die Vertrauensbeziehung. Es gibt nichts zu deinstallieren und kein Agent läuft in Ihrem Konto.',
  'faq.q5': 'Funktioniert es auf dem Handy?',
  'faq.a5':
    'Ja. Jede Seite ist so gebaut, dass sie von einem 320-px-Faltgerät bis zu einem 4K-Display ohne horizontales Scrollen funktioniert.',

  'cta.heading': 'Bereit, es mit Ihren eigenen Daten zu sehen?',
  'cta.subtitle': 'Erstellen Sie ein Konto, verbinden Sie eine schreibgeschützte Rolle, und die Konsole füllt sich aus Ihrem echten AWS-Konto.',
  'cta.createAccount': 'Konto erstellen',
  'cta.github': 'Quellcode auf GitHub ansehen',

  'footer.brand': 'Three-Tier Console',
  'footer.tagline': 'Eine offene, schreibgeschützte Konsole für AWS-Drei-Schichten-Architekturen. MIT-Lizenz.',
  'footer.product': 'Produkt',
  'footer.account': 'Konto',
  'footer.resources': 'Ressourcen',
  'footer.openConsole': 'Konsole öffnen',
  'footer.accountSettings': 'Kontoeinstellungen',
  'footer.signIn': 'Anmelden',
  'footer.createAccount': 'Konto erstellen',
  'footer.resetPassword': 'Passwort zurücksetzen',
  'footer.github': 'GitHub-Repository',
  'footer.awsSetup': 'AWS-Einrichtungsanleitung',
  'footer.manual': 'Benutzerhandbuch',
  'footer.legal': 'Nicht mit Amazon Web Services verbunden. AWS und die Dienstnamen sind Marken von Amazon.com, Inc.',

  'cookie.title': 'Cookies auf dieser Seite',
  'cookie.body':
    'Wir verwenden notwendige Cookies, um Sie angemeldet zu halten und Ihr Theme zu speichern. Keine Werbung und kein Tracking durch Dritte.',
  'cookie.manualLink': 'Benutzerhandbuch lesen',
  'cookie.accept': 'Alle akzeptieren',
  'cookie.decline': 'Ablehnen',

  'auth.backTooltip': 'Zurück zur Willkommensseite',
  'auth.back': 'Zurück zur Willkommensseite',
  'auth.email': 'E-Mail',
  'auth.password': 'Passwort',
  'auth.emailPlaceholder': 'you@company.com',

  'login.title': 'Anmelden',
  'login.subtitle': 'Greifen Sie auf die Konsole zu, verbinden Sie Ihr AWS-Konto und verwalten Sie Einstellungen.',
  'login.newHere': 'Neu hier?',
  'login.createAccount': 'Konto erstellen',
  'login.forgot': 'Passwort vergessen?',
  'login.remember': 'Angemeldet bleiben',
  'login.rememberTooltip': 'Hält Sie auf diesem Gerät angemeldet',
  'login.rememberAria': 'Auf diesem Gerät angemeldet bleiben',
  'login.submit': 'Anmelden',
  'login.signingIn': 'Anmeldung…',
  'login.tryAgainIn': 'Erneut versuchen in {seconds} s',
  'login.passwordPlaceholder': 'Ihr Passwort',
  'login.welcomeBack': 'Willkommen zurück',
  'login.errorGeneric': 'Anmeldung fehlgeschlagen',
  'login.fixFields': 'Bitte korrigieren Sie die markierten Felder.',
  'login.retryHint': 'Sie können es in {seconds} s erneut versuchen.',
  'login.unverified': 'Wir konnten diese Übermittlung nicht prüfen. Bitte versuchen Sie es erneut.',

  'signup.title': 'Konto erstellen',
  'signup.subtitle': 'Kostenlos starten. Verbinden Sie eine schreibgeschützte AWS-Rolle, wann Sie möchten.',
  'signup.haveAccount': 'Sie haben bereits ein Konto?',
  'signup.signIn': 'Anmelden',
  'signup.fullName': 'Vollständiger Name',
  'signup.confirmPassword': 'Passwort bestätigen',
  'signup.passwordsMatch': 'Passwörter stimmen überein',
  'signup.agree': 'Ich stimme den {terms} und der {privacy} zu.',
  'signup.terms': 'Nutzungsbedingungen',
  'signup.privacy': 'Datenschutzrichtlinie',
  'signup.agreeAria': 'Nutzungsbedingungen und Datenschutzrichtlinie akzeptieren',
  'signup.agreeTooltip': 'Erforderlich, bevor Sie ein Konto erstellen können',
  'signup.submit': 'Konto erstellen',
  'signup.creating': 'Konto wird erstellt…',
  'signup.termsRequired': 'Bitte akzeptieren Sie die Bedingungen, um fortzufahren',
  'signup.namePlaceholder': 'Ada Lovelace',
  'signup.passwordPlaceholder': 'Mindestens 8 Zeichen',
  'signup.confirmPlaceholder': 'Passwort wiederholen',
  'signup.createdVerify': 'Konto erstellt - prüfen Sie Ihren Posteingang',
  'signup.createdVerifyDesc': 'Bestätigen Sie Ihre E-Mail und verbinden Sie dann Ihr AWS-Konto.',
  'signup.created': 'Konto erstellt',
  'signup.createdDesc': 'Nächster Schritt: Verbinden Sie Ihr AWS-Konto.',
  'signup.errorGeneric': 'Registrierung fehlgeschlagen',
  'signup.unverified': 'Wir konnten diese Übermittlung nicht prüfen. Bitte versuchen Sie es erneut.',

  'forgot.title': 'Passwort vergessen?',
  'forgot.subtitle': 'Geben Sie Ihre E-Mail ein und wir senden Ihnen einen sicheren Link zum Zurücksetzen.',
  'forgot.send': 'Link senden',
  'forgot.sentTitle': 'Prüfen Sie Ihren Posteingang',
  'forgot.sentSubtitle': 'Wenn diese Adresse ein Konto hat, ist der Link unterwegs.',
  'forgot.sentBody': 'Wir haben einen Link zum Zurücksetzen des Passworts an {email} gesendet.',
  'forgot.demoNote': ' (Demo-Modus: Es wird keine echte E-Mail gesendet.)',
  'forgot.backToSignIn': 'Zurück zur Anmeldung',
  'forgot.errorGeneric': 'Die E-Mail zum Zurücksetzen konnte nicht gesendet werden',

  'reset.title': 'Neues Passwort festlegen',
  'reset.subtitle': 'Wählen Sie ein starkes Passwort, das Sie noch nie verwendet haben.',
  'reset.newPassword': 'Neues Passwort',
  'reset.confirmPassword': 'Passwort bestätigen',
  'reset.update': 'Passwort aktualisieren',
  'reset.updating': 'Aktualisierung…',
  'reset.invalid':
    'Dieser Link zum Zurücksetzen ist ungültig oder abgelaufen. Fordern Sie auf der Anmeldeseite einen neuen an.',
  'reset.success': 'Passwort aktualisiert',
  'reset.errorGeneric': 'Das Passwort konnte nicht aktualisiert werden',
  'reset.passwordPlaceholder': 'Mindestens 8 Zeichen',
  'reset.confirmPlaceholder': 'Passwort wiederholen',

  'verify.title': 'E-Mail bestätigen',
  'verify.subtitle': 'Ein kurzer Schritt, um das Dashboard freizuschalten.',
  'verify.bodyWithEmail':
    'Wir haben einen Bestätigungslink an {email} gesendet. Öffnen Sie ihn in diesem Browser, um die Registrierung abzuschließen.',
  'verify.bodyNoEmail':
    'Wir haben einen Bestätigungslink gesendet. Öffnen Sie ihn in diesem Browser, um die Registrierung abzuschließen.',
  'verify.demoNote': 'Demo-Modus: Es wird keine echte E-Mail gesendet - Sie können bereits fortfahren.',
  'verify.checkSpam': 'Nichts erhalten? Prüfen Sie den Spam oder senden Sie unten erneut.',
  'verify.resend': 'E-Mail erneut senden',
  'verify.resending': 'Wird erneut gesendet…',
  'verify.sent': 'Bestätigungs-E-Mail gesendet',
  'verify.continue': 'Weiter zum Dashboard',
  'verify.errorGeneric': 'Die E-Mail konnte nicht erneut gesendet werden',

  'demo.title': 'Nur lokale Konten.',
  'demo.body':
    'Supabase ist nicht konfiguriert, daher werden Konten nur in diesem Browser gespeichert. Legen Sie {url} und {key} fest, um echte E-Mail- und Passwort-Zurücksetzungsabläufe zu aktivieren.',

  'magic.tooltip': 'Mit einem Einmal-Link statt einem Passwort anmelden',
  'magic.open': 'Anmeldelink per E-Mail senden',
  'magic.emailLabel': 'E-Mail für den Anmeldelink',
  'magic.send': 'Link senden',
  'magic.sending': 'Wird gesendet…',
  'magic.sentTitle': 'Prüfen Sie Ihren Posteingang',
  'magic.sentBody':
    'Wenn ein Konto für {email} existiert, ist ein Anmeldelink unterwegs. Der Link läuft bald ab, verwenden Sie ihn zügig.',
  'magic.errorGeneric': 'Der Link konnte nicht gesendet werden',

  'notFound.title': 'Seite nicht gefunden',
  'notFound.body':
    'Die gesuchte Seite existiert nicht oder wurde möglicherweise verschoben. Kehren Sie zur Startseite zurück oder melden Sie sich an, um die Konsole zu erreichen.',
  'notFound.home': 'Zurück zur Startseite',
  'notFound.signIn': 'Anmelden',

  'doc.landing': 'AWS-Drei-Schichten-Konsole - Architektur verstehen und betreiben',
  'doc.login': 'Anmelden · Three-Tier Console',
  'doc.signup': 'Konto erstellen · Three-Tier Console',
  'doc.forgot': 'Passwort zurücksetzen · Three-Tier Console',
  'doc.reset': 'Neues Passwort · Three-Tier Console',
  'doc.verify': 'E-Mail bestätigen · Three-Tier Console',
  'doc.notFound': 'Seite nicht gefunden · Three-Tier Console',
};
