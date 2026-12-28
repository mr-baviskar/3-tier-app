/**
 * English copy for the public surfaces (landing, auth, cookie notice) and the
 * shared chrome. This object is the source of truth: its keys define
 * `TranslationKey`, and every other locale is typed against it, so a missing
 * or stray key is a build error rather than a blank string at runtime.
 *
 * Interpolation uses `{name}` tokens; see `interpolate`/`tParts` in context.tsx.
 * Do NOT add `as const` here - values must stay `string` for the other locales
 * to type-check against an object of different literals.
 */
export const en = {
  // ---------------------------------------------------------------- Chrome
  'common.skipToContent': 'Skip to content',
  'common.language': 'Language',
  'common.changeLanguage': 'Change language',

  // ------------------------------------------------------------------- Nav
  'nav.architecture': 'Architecture',
  'nav.architectureDesc': 'The three tiers and the AWS services',
  'nav.features': 'Features',
  'nav.featuresDesc': 'Metrics, topology, modules and cost',
  'nav.how': 'How it works',
  'nav.howDesc': 'Connect a read-only AWS role in four steps',
  'nav.security': 'Security',
  'nav.securityDesc': 'External ID, least privilege, no stored keys',
  'nav.faq': 'FAQ',
  'nav.faqDesc': 'Answers to the questions people ask',
  'nav.manual': 'User Manual',
  'nav.manualDesc': 'Step-by-step guide to every part of the console',
  'nav.landingLabel': 'Landing',
  'nav.mobileLabel': 'Landing, mobile',

  // ---------------------------------------------------------------- Header
  'header.signIn': 'Sign in',
  'header.getStarted': 'Get started',
  'header.openConsole': 'Open console',
  'header.account': 'Account',
  'header.openMenu': 'Open menu',
  'header.closeMenu': 'Close menu',
  'header.openMenuTooltip': 'Open the navigation menu',
  'header.closeMenuTooltip': 'Close the navigation menu',

  // ------------------------------------------------------------------ Hero
  'hero.badge': 'AWS three-tier observability',
  'hero.title': 'A clearer way to run your three-tier AWS stack.',
  'hero.subtitle':
    'Metrics, topology, Terraform modules, environment diffs and cost in one read-only console. Connect your own account with an External ID - no access keys, no write access, revoke any time.',
  'hero.signedInAs': 'Signed in as',
  'hero.openConsole': 'Open the console',
  'hero.connectAws': 'Connect your AWS account',
  'hero.createAccount': 'Create your account',
  'hero.signInConsole': 'Sign in to the console',
  'hero.trustNoCard': 'No credit card',
  'hero.trustReadOnly': 'Read-only AWS role (External ID)',
  'hero.trustRevoke': 'Revoke access any time',
  'hero.readManual': 'Read the user manual',

  // -------------------------------------------------------------- Explorer
  'explorer.kicker': 'The stack this console runs',
  'explorer.hint': 'Select a stage to inspect it',
  'explorer.groupLabel': 'Architecture stages',
  'explorer.footnote':
    'Every stage is drawn from your own AWS resources once connected. Until then the console shows an honest empty state - never made-up numbers.',
  'explorer.tier.presentation': 'Presentation tier',
  'explorer.tier.application': 'Application tier',
  'explorer.tier.data': 'Data tier',
  'explorer.route53.blurb':
    'Latency-based routing and health checks resolve the hostname before a request ever reaches an instance.',
  'explorer.cloudfront.blurb':
    'The CDN terminates TLS at the edge and keeps static assets cached close to the visitor.',
  'explorer.alb.blurb':
    'Layer-7 routing spreads traffic across healthy targets and owns the inbound security group.',
  'explorer.asg.blurb':
    'The Auto Scaling group adds or removes instances from CloudWatch metrics and target health.',
  'explorer.rds.blurb':
    'A Multi-AZ database holds the state, with connection pressure surfaced next to CPU and latency.',

  // -------------------------------------------------------------- Services
  'services.kicker': 'The AWS services, explained in one place',

  // ----------------------------------------------------------------- Facts
  'facts.readOnly': 'Read-only',
  'facts.tiersValue': '3 tiers',
  'facts.keysLabel': 'Long-lived AWS keys stored',
  'facts.iamLabel': 'IAM policy by construction',
  'facts.tiersLabel': 'Presentation, application, data',
  'facts.refreshLabel': 'Refresh while the tab is visible',

  // ----------------------------------------------------------------- Tiers
  'tiers.heading': 'The three tiers, one console',
  'tiers.subtitle': 'Presentation, application and data - each with the metrics and Terraform that describe it.',
  'tiers.presentation.title': 'Edge & web layer',
  'tiers.presentation.body':
    'Route 53, CloudFront and the Application Load Balancer, shown as a pannable topology you can cross-reference against the Terraform that builds it.',
  'tiers.application.title': 'Compute layer',
  'tiers.application.body':
    'Auto Scaling groups and their instances, with CloudWatch CPU, request and error metrics for the time window you pick.',
  'tiers.data.title': 'Database layer',
  'tiers.data.body':
    'RDS / Aurora instances and connection pressure, with describe data straight from your account - never a stand-in.',

  // ---------------------------------------------------------- Capabilities
  'cap.metrics.title': 'Live metrics dashboard',
  'cap.metrics.body': 'CPU, requests, latency, error rate and RDS connections, read from CloudWatch for the range you choose.',
  'cap.topology.title': 'Topology from your resources',
  'cap.topology.body':
    'A diagram built from real Terraform state or AWS describe calls: Route 53 → CloudFront → ALB → ASG → RDS.',
  'cap.modules.title': 'Terraform module explorer',
  'cap.modules.body': 'Upload your .tf module and browse inputs, outputs and dependencies with syntax-highlighted HCL.',
  'cap.diff.title': 'Environment diffing',
  'cap.diff.body': 'Compare two uploaded or connected environments side by side and see only the differences that matter.',
  'cap.sandbox.title': 'API sandbox',
  'cap.sandbox.body': 'Send real requests through a server-side proxy and keep a history of exactly what you called.',
  'cap.cost.title': 'Cost from Cost Explorer',
  'cap.cost.body': 'Spend and forecast read from the AWS Cost Explorer API when the read-only role includes it.',

  // ---------------------------------------------------------------- How it works
  'how.heading': 'Connect your AWS account in four steps',
  'how.subtitle':
    'You keep the keys; the console gets a revocable, read-only view. The whole handshake is deliberately boring and inspectable.',
  'step.1.title': 'Create your account',
  'step.1.body': 'Create an account with your email. No AWS details are needed yet.',
  'step.2.title': 'Copy your External ID',
  'step.2.body': 'The console generates a unique ID to paste into the role trust policy.',
  'step.3.title': 'Create the read-only role',
  'step.3.body': 'Use the CloudFormation quick-create link or the Terraform snippet - read access only.',
  'step.4.title': 'Verify and go live',
  'step.4.body': 'Paste the Role ARN; the console runs a live sts:AssumeRole before any data is shown.',
  'how.trust1': 'sts:AssumeRole with an ExternalId condition',
  'how.trust2': 'CloudWatch, EC2/ASG/ELB/RDS describe and Cost Explorer read',
  'how.trust3': 'Short-lived credentials held server-side only',

  // -------------------------------------------------------------- Security
  'security.badge': 'Security model',
  'security.heading': 'Built to be handed a read-only key',
  'security.subtitle':
    'The console is designed so the worst case is still harmless. Least privilege is not a slogan here - it is the trust policy.',
  'security.keys.title': 'No access keys, ever',
  'security.keys.body':
    'You create a role that trusts the app account. Your long-lived keys are never asked for or stored.',
  'security.externalId.title': 'External ID binding',
  'security.externalId.body':
    'A per-user External ID is enforced in the trust policy, closing the confused-deputy gap.',
  'security.readonly.title': 'Read-only by construction',
  'security.readonly.body':
    'The policy grants describe and read actions only - no create, update or delete is possible.',
  'security.shortLived.title': 'Short-lived credentials',
  'security.shortLived.body':
    'AssumeRole sessions are held server-side, scoped to your account, and dropped when they expire.',
  'security.policyNote': 'Plus a read-only policy: CloudWatch, EC2/ASG/ELB/RDS describe and Cost Explorer read.',

  // ------------------------------------------------------------------- FAQ
  'faq.heading': 'Questions people actually ask',
  'faq.q1': 'Do you ask for my AWS access keys?',
  'faq.a1':
    'Never. You create a read-only IAM role that trusts the app account with a unique External ID. The console only ever receives short-lived, assumed credentials and they stay server-side.',
  'faq.q2': 'What can the console read?',
  'faq.a2':
    'CloudWatch metrics, describe calls for EC2, Auto Scaling, Elastic Load Balancing and RDS, and Cost Explorer. There are no write actions in the policy at all.',
  'faq.q3': 'What do I see before I connect an account?',
  'faq.a3':
    'An honest empty state on every screen with a clear action to connect AWS or upload Terraform files. No invented metrics, logs or costs are ever shown.',
  'faq.q4': 'How do I revoke access?',
  'faq.a4':
    'Delete the role or remove the trust relationship. There is nothing to uninstall and no agent runs inside your account.',
  'faq.q5': 'Does it work on a phone?',
  'faq.a5':
    'Yes. Every page is built to work from a 320px foldable through to a 4K display, with no horizontal scrolling.',

  // ------------------------------------------------------------------- CTA
  'cta.heading': 'Ready to see it with your own data?',
  'cta.subtitle': 'Create an account, connect a read-only role, and the console fills in from your real AWS account.',
  'cta.createAccount': 'Create your account',
  'cta.github': 'View the source on GitHub',

  // ---------------------------------------------------------------- Footer
  'footer.brand': 'Three-Tier Console',
  'footer.tagline': 'An open, read-only console for AWS three-tier architectures. MIT licensed.',
  'footer.product': 'Product',
  'footer.account': 'Account',
  'footer.resources': 'Resources',
  'footer.openConsole': 'Open console',
  'footer.accountSettings': 'Account settings',
  'footer.signIn': 'Sign in',
  'footer.createAccount': 'Create account',
  'footer.resetPassword': 'Reset password',
  'footer.github': 'GitHub repository',
  'footer.awsSetup': 'AWS setup guide',
  'footer.manual': 'User Manual',
  'footer.legal':
    'Not affiliated with Amazon Web Services. AWS and the service names are trademarks of Amazon.com, Inc.',

  // --------------------------------------------------------------- Cookies
  'cookie.title': 'Cookies on this site',
  'cookie.body':
    'We use essential cookies to keep you signed in and remember your theme. No advertising or third-party tracking.',
  'cookie.manualLink': 'Read the user manual',
  'cookie.accept': 'Accept all',
  'cookie.decline': 'Decline',

  // ------------------------------------------------------------------ Auth
  'auth.backTooltip': 'Back to the welcome page',
  'auth.back': 'Back to welcome',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.emailPlaceholder': 'you@company.com',

  'login.title': 'Sign in',
  'login.subtitle': 'Access the console, connect your AWS account and manage settings.',
  'login.newHere': 'New here?',
  'login.createAccount': 'Create an account',
  'login.forgot': 'Forgot password?',
  'login.remember': 'Remember me',
  'login.rememberTooltip': 'Keeps you signed in on this device',
  'login.rememberAria': 'Remember me on this device',
  'login.submit': 'Sign in',
  'login.signingIn': 'Signing in…',
  'login.tryAgainIn': 'Try again in {seconds}s',
  'login.passwordPlaceholder': 'Your password',
  'login.welcomeBack': 'Welcome back',
  'login.errorGeneric': 'Sign-in failed',
  'login.fixFields': 'Please fix the highlighted fields.',
  'login.retryHint': 'You can try again in {seconds}s.',
  'login.unverified': 'We could not verify that submission. Please try again.',

  'signup.title': 'Create your account',
  'signup.subtitle': 'Free to start. Connect a read-only AWS role whenever you are ready.',
  'signup.haveAccount': 'Already have an account?',
  'signup.signIn': 'Sign in',
  'signup.fullName': 'Full name',
  'signup.confirmPassword': 'Confirm password',
  'signup.passwordsMatch': 'Passwords match',
  'signup.agree': 'I agree to the {terms} and {privacy}.',
  'signup.terms': 'Terms of Service',
  'signup.privacy': 'Privacy Policy',
  'signup.agreeAria': 'Accept the Terms of Service and Privacy Policy',
  'signup.agreeTooltip': 'Required before you can create an account',
  'signup.submit': 'Create account',
  'signup.creating': 'Creating account…',
  'signup.termsRequired': 'Please accept the terms to continue',
  'signup.namePlaceholder': 'Ada Lovelace',
  'signup.passwordPlaceholder': 'At least 8 characters',
  'signup.confirmPlaceholder': 'Repeat your password',
  'signup.createdVerify': 'Account created - check your inbox',
  'signup.createdVerifyDesc': 'Verify your email, then connect your AWS account.',
  'signup.created': 'Account created',
  'signup.createdDesc': 'Next step: connect your AWS account.',
  'signup.errorGeneric': 'Sign-up failed',
  'signup.unverified': 'We could not verify that submission. Please try again.',

  'forgot.title': 'Forgot your password?',
  'forgot.subtitle': 'Enter your email and we will send you a secure reset link.',
  'forgot.send': 'Send reset link',
  'forgot.sentTitle': 'Check your inbox',
  'forgot.sentSubtitle': 'If that address has an account, a reset link is on its way.',
  'forgot.sentBody': 'We sent a password-reset link to {email}.',
  'forgot.demoNote': ' (Demo mode: no email is actually sent.)',
  'forgot.backToSignIn': 'Back to sign in',
  'forgot.errorGeneric': 'Could not send the reset email',

  'reset.title': 'Set a new password',
  'reset.subtitle': 'Choose a strong password you have not used before.',
  'reset.newPassword': 'New password',
  'reset.confirmPassword': 'Confirm password',
  'reset.update': 'Update password',
  'reset.updating': 'Updating…',
  'reset.invalid': 'This reset link is invalid or has expired. Request a new one from the sign-in page.',
  'reset.success': 'Password updated',
  'reset.errorGeneric': 'Could not update the password',
  'reset.passwordPlaceholder': 'At least 8 characters',
  'reset.confirmPlaceholder': 'Repeat your password',

  'verify.title': 'Verify your email',
  'verify.subtitle': 'One quick step to unlock the dashboard.',
  'verify.bodyWithEmail': 'We sent a verification link to {email}. Open it in this browser to finish signing up.',
  'verify.bodyNoEmail': 'We sent a verification link. Open it in this browser to finish signing up.',
  'verify.demoNote': 'Demo mode: no email is actually sent - you are already able to continue.',
  'verify.checkSpam': 'Didn’t get it? Check spam, or resend below.',
  'verify.resend': 'Resend email',
  'verify.resending': 'Resending…',
  'verify.sent': 'Verification email sent',
  'verify.continue': 'Continue to dashboard',
  'verify.errorGeneric': 'Could not resend the email',

  'demo.title': 'Local accounts only.',
  'demo.body':
    'Supabase is not configured, so accounts are stored in this browser only. Set {url} and {key} to enable real email and password-reset flows.',

  'magic.tooltip': 'Sign in with a one-time link instead of a password',
  'magic.open': 'Email me a sign-in link',
  'magic.emailLabel': 'Sign-in link email',
  'magic.send': 'Send link',
  'magic.sending': 'Sending…',
  'magic.sentTitle': 'Check your inbox',
  'magic.sentBody':
    'If an account exists for {email}, a sign-in link is on its way. The link expires shortly, so use it soon.',
  'magic.errorGeneric': 'Could not send the link',

  // --------------------------------------------------------- Console shell
  'csec.console': 'Console',
  'csec.operations': 'Operations',
  'csec.account': 'Account',
  'cnav.console.label': 'Console',
  'cnav.console.short': 'Console',
  'cnav.console.desc': 'Metrics, health & real resources',
  'cnav.modules.label': 'Modules',
  'cnav.modules.short': 'Modules',
  'cnav.modules.desc': 'Terraform module explorer',
  'cnav.environments.label': 'Environments',
  'cnav.environments.short': 'Envs',
  'cnav.environments.desc': 'Compare environments & estimate cost',
  'cnav.source.label': 'Source',
  'cnav.source.short': 'Source',
  'cnav.source.desc': 'Source code viewer & API sandbox',
  'cnav.docs.label': 'Docs',
  'cnav.docs.short': 'Docs',
  'cnav.docs.desc': 'Guides, playbooks & onboarding',
  'cnav.manual.label': 'User Manual',
  'cnav.manual.short': 'Manual',
  'cnav.manual.desc': 'Interactive guide to using the console',
  'cnav.topology.label': 'Topology',
  'cnav.topology.short': 'Topology',
  'cnav.topology.desc': 'Architecture diagram & layers',
  'cnav.costs.label': 'Cost Explorer',
  'cnav.costs.short': 'Costs',
  'cnav.costs.desc': 'Spend, forecast & savings',
  'cnav.security.label': 'Security',
  'cnav.security.short': 'Security',
  'cnav.security.desc': 'Findings, network & IAM posture',
  'cnav.logs.label': 'Logs',
  'cnav.logs.short': 'Logs',
  'cnav.logs.desc': 'Log & event stream',
  'cnav.deployments.label': 'Deployments',
  'cnav.deployments.short': 'Deploys',
  'cnav.deployments.desc': 'CI/CD pipeline & rollbacks',
  'cnav.dashboard.label': 'Dashboard',
  'cnav.dashboard.short': 'Account',
  'cnav.dashboard.desc': 'Connected account overview',
  'cnav.connections.label': 'Connections',
  'cnav.connections.short': 'Connect',
  'cnav.connections.desc': 'Link a read-only AWS account',
  'cnav.permissions.label': 'Permissions',
  'cnav.permissions.short': 'Perms',
  'cnav.permissions.desc': 'Required read-only IAM actions',
  'cnav.settings.label': 'Settings',
  'cnav.settings.short': 'Settings',
  'cnav.settings.desc': 'Profile, appearance & security',

  'shell.brandSubtitle': 'AWS operations console',
  'shell.primaryAria': 'Primary',
  'shell.githubRepo': 'GitHub repo',
  'shell.collapse': 'Collapse',
  'shell.expandTooltip': 'Expand the sidebar',
  'shell.collapseTooltip': 'Collapse the sidebar to icons',
  'shell.expandAria': 'Expand sidebar',
  'shell.collapseAria': 'Collapse sidebar',
  'shell.breadcrumbAria': 'Breadcrumb',
  'shell.skipToContent': 'Skip to content',
  'shell.footer':
    'Three-Tier Console - an open operations console for AWS three-tier architectures. Connect a read-only IAM role to see live metrics, topology and costs.',

  'topbar.paletteTooltip': 'Open the command palette - search, jump to a page and run actions (⌘K)',
  'topbar.paletteAria': 'Open command palette',
  'topbar.searchPlaceholder': 'Search or jump to…',
  'topbar.openPalette': 'Open the command palette',
  'topbar.searchAria': 'Search',

  'account.signIn': 'Sign in',
  'account.signedOut': 'Signed out',
  'account.signOutFailed': 'Sign out failed',
  'account.openTooltip': 'Open the account menu - profile, appearance and sign out',
  'account.openAria': 'Open account menu',
  'account.title': 'Account',
  'account.signedIn': 'Signed in',
  'account.localSession': 'Local session',
  'account.unverified': 'Unverified',
  'account.appearance': 'Appearance',
  'account.theme': 'Theme',
  'account.themeLight': 'Light',
  'account.themeDark': 'Dark',
  'account.themeSystem': 'System',
  'account.shortcuts': 'Keyboard shortcuts',
  'account.signOut': 'Sign out',
  'account.signOutTitle': 'Sign out?',
  'account.signOutBody':
    'You’ll be returned to the welcome page and will need to sign in again to reach the console.',
  'account.cancel': 'Cancel',
  'account.signingOut': 'Signing out…',

  'mobile.more': 'More',
  'mobile.currentPage': '(current page)',
  'mobile.primaryAria': 'Primary mobile',

  'palette.label': 'Command palette',
  'palette.placeholder': 'Search pages, modules, docs, actions…',
  'palette.empty': 'No results for “{query}”.',
  'palette.groupNavigation': 'Navigation',
  'palette.groupOperations': 'Operations',
  'palette.groupAccount': 'Account',
  'palette.groupActions': 'Actions',
  'palette.groupModules': 'Terraform modules',
  'palette.groupDocs': 'Documentation',
  'palette.darkTheme': 'Switch to dark theme',
  'palette.lightTheme': 'Switch to light theme',
  'palette.shortcuts': 'Show keyboard shortcuts',

  'notif.title': 'Notifications',
  'notif.clearAll': 'Clear all',
  'notif.empty': 'No alerts yet. Events from your connected resources will appear here.',
  'notif.aria': 'Notifications ({count})',
  'notif.tooltipNone': 'Notifications - no new events',
  'notif.tooltipOne': 'Notifications - 1 recent alarm, deploy and scaling event',
  'notif.tooltipMany': 'Notifications - {count} recent alarm, deploy and scaling events',

  'conn.liveTooltip': 'Live from AWS account {account} · {region}',
  'conn.connectedAria': 'AWS connected to account {account} in {region}',
  'conn.connected': 'AWS connected',
  'conn.notConnectedTooltip': 'No AWS account connected - connect a read-only role for live metrics',
  'conn.notConnectedAria': 'No AWS account connected. Connect a read-only role for live metrics.',
  'conn.notConnected': 'Not connected',

  'theme.tooltip': 'Theme: {theme} (click for {next})',
  'theme.aria': 'Current theme {theme}. Switch to {next}.',

  'state.error': 'Something went wrong',
  'state.tryAgain': 'Try again',
  'state.increaseBy': 'increased by',
  'state.decreaseBy': 'decreased by',
  'stat.trend': '{label} trend',

  'tour.srTitle': 'Welcome tour',
  'tour.skip': 'Skip',
  'tour.next': 'Next',
  'tour.getStarted': 'Get started',
  'tour.1.title': 'Connect your AWS account',
  'tour.1.body':
    'Link a read-only IAM role (with an External ID) on the Connections page. Until then every screen shows an honest empty state - no sample numbers.',
  'tour.2.title': 'Operations console',
  'tour.2.body':
    'CloudWatch metrics, resource counts and costs stream in from your account. Switch time ranges and pause polling at any time.',
  'tour.3.title': 'Interactive architecture',
  'tour.3.body':
    'Drag the diagram to explore the three tiers, and click any node to inspect its configuration and related Terraform module.',
  'tour.4.title': 'Compare & estimate cost',
  'tour.4.body':
    'Diff dev/staging/prod side by side and model your own sizing with the list-price cost calculator.',
  'tour.5.title': 'Move fast',
  'tour.5.body': 'Press ⌘K / Ctrl+K for the command palette and ? for the full keyboard shortcut list.',

  'shortcuts.title': 'Keyboard shortcuts',
  'shortcuts.cmdPalette': 'Open command palette',
  'shortcuts.toggleSidebar': 'Toggle sidebar',
  'shortcuts.showPanel': 'Show this shortcuts panel',
  'shortcuts.goConsole': 'Go to Console',
  'shortcuts.goTopology': 'Go to Topology',
  'shortcuts.goModules': 'Go to Modules',
  'shortcuts.goEnvironments': 'Go to Environments',
  'shortcuts.goSource': 'Go to Source',
  'shortcuts.goDocs': 'Go to Docs',
  'shortcuts.goManual': 'Go to User Manual',
  'shortcuts.goCosts': 'Go to Cost Explorer',
  'shortcuts.goLogs': 'Go to Logs',
  'shortcuts.sendRequest': 'Send request (API sandbox)',
  'shortcuts.closeDialogs': 'Close dialogs',

  // -------------------------------------------------------------- Not found
  'notFound.title': 'Page not found',
  'notFound.body':
    'The page you’re looking for doesn’t exist or may have moved. Head back to the welcome page, or sign in to reach the console.',
  'notFound.home': 'Back to home',
  'notFound.signIn': 'Sign in',
  'notFound.inBody': 'That route doesn’t exist in the console. Here are some places that do.',
  'notFound.inNotFound': 'We couldn’t find the page you were looking for.',
  'notFound.backToConsole': 'Back to console',
  'notFound.suggestedAria': 'Suggested pages',
  'title.source': 'Source & API sandbox',
  'title.docsAws': 'Connecting AWS',

  // --------------------------------------------------------- Document titles
  'doc.landing': 'AWS Three-Tier Console - understand and operate your architecture',
  'doc.login': 'Sign in · Three-Tier Console',
  'doc.signup': 'Create account · Three-Tier Console',
  'doc.forgot': 'Reset password · Three-Tier Console',
  'doc.reset': 'Set new password · Three-Tier Console',
  'doc.verify': 'Verify your email · Three-Tier Console',
  'doc.notFound': 'Page not found · Three-Tier Console',
};
