import type { Dict } from './types';

/** Spanish (es). Product, service and acronym names stay as-is. */
export const es: Dict = {
  'common.skipToContent': 'Saltar al contenido',
  'common.language': 'Idioma',
  'common.changeLanguage': 'Cambiar idioma',

  'nav.architecture': 'Arquitectura',
  'nav.architectureDesc': 'Las tres capas y los servicios de AWS',
  'nav.features': 'Funciones',
  'nav.featuresDesc': 'Métricas, topología, módulos y coste',
  'nav.how': 'Cómo funciona',
  'nav.howDesc': 'Conecta un rol de AWS de solo lectura en cuatro pasos',
  'nav.security': 'Seguridad',
  'nav.securityDesc': 'External ID, mínimo privilegio, sin claves almacenadas',
  'nav.faq': 'Preguntas frecuentes',
  'nav.faqDesc': 'Respuestas a las preguntas que la gente hace',
  'nav.manual': 'Manual de usuario',
  'nav.manualDesc': 'Guía paso a paso de cada parte de la consola',
  'nav.landingLabel': 'Inicio',
  'nav.mobileLabel': 'Inicio, móvil',

  'header.signIn': 'Iniciar sesión',
  'header.getStarted': 'Empezar',
  'header.openConsole': 'Abrir consola',
  'header.account': 'Cuenta',
  'header.openMenu': 'Abrir menú',
  'header.closeMenu': 'Cerrar menú',
  'header.openMenuTooltip': 'Abrir el menú de navegación',
  'header.closeMenuTooltip': 'Cerrar el menú de navegación',

  'hero.badge': 'Observabilidad de tres capas en AWS',
  'hero.title': 'Una forma más clara de operar tu stack de AWS de tres capas.',
  'hero.subtitle':
    'Métricas, topología, módulos de Terraform, diferencias entre entornos y coste en una única consola de solo lectura. Conecta tu propia cuenta con un External ID: sin claves de acceso, sin permisos de escritura, revoca cuando quieras.',
  'hero.signedInAs': 'Sesión iniciada como',
  'hero.openConsole': 'Abrir la consola',
  'hero.connectAws': 'Conecta tu cuenta de AWS',
  'hero.createAccount': 'Crea tu cuenta',
  'hero.signInConsole': 'Inicia sesión en la consola',
  'hero.trustNoCard': 'Sin tarjeta de crédito',
  'hero.trustReadOnly': 'Rol de AWS de solo lectura (External ID)',
  'hero.trustRevoke': 'Revoca el acceso cuando quieras',
  'hero.readManual': 'Leer el manual de usuario',

  'explorer.kicker': 'El stack sobre el que corre esta consola',
  'explorer.hint': 'Elige una etapa para inspeccionarla',
  'explorer.groupLabel': 'Etapas de la arquitectura',
  'explorer.footnote':
    'Cada etapa se dibuja desde tus propios recursos de AWS una vez conectado. Hasta entonces, la consola muestra un estado vacío honesto, nunca cifras inventadas.',
  'explorer.tier.presentation': 'Capa de presentación',
  'explorer.tier.application': 'Capa de aplicación',
  'explorer.tier.data': 'Capa de datos',
  'explorer.route53.blurb':
    'El enrutamiento por latencia y las comprobaciones de estado resuelven el nombre de host antes de que una petición llegue a cualquier instancia.',
  'explorer.cloudfront.blurb':
    'La CDN termina TLS en el borde y mantiene los recursos estáticos en caché cerca del visitante.',
  'explorer.alb.blurb':
    'El enrutamiento de capa 7 reparte el tráfico entre destinos sanos y gestiona el grupo de seguridad de entrada.',
  'explorer.asg.blurb':
    'El grupo de Auto Scaling añade o quita instancias según las métricas de CloudWatch y el estado de los destinos.',
  'explorer.rds.blurb':
    'Una base de datos Multi-AZ guarda el estado, con la presión de conexiones mostrada junto a la CPU y la latencia.',

  'services.kicker': 'Los servicios de AWS, explicados en un solo lugar',

  'facts.readOnly': 'Solo lectura',
  'facts.tiersValue': '3 capas',
  'facts.keysLabel': 'Claves de AWS de larga duración almacenadas',
  'facts.iamLabel': 'Política de IAM por diseño',
  'facts.tiersLabel': 'Presentación, aplicación, datos',
  'facts.refreshLabel': 'Se actualiza mientras la pestaña está visible',

  'tiers.heading': 'Las tres capas, una consola',
  'tiers.subtitle': 'Presentación, aplicación y datos, cada una con las métricas y el Terraform que la describen.',
  'tiers.presentation.title': 'Capa de borde y web',
  'tiers.presentation.body':
    'Route 53, CloudFront y el Application Load Balancer, mostrados como una topología que puedes desplazar y cotejar con el Terraform que la construye.',
  'tiers.application.title': 'Capa de cómputo',
  'tiers.application.body':
    'Grupos de Auto Scaling y sus instancias, con métricas de CPU, peticiones y errores de CloudWatch para el intervalo que elijas.',
  'tiers.data.title': 'Capa de base de datos',
  'tiers.data.body':
    'Instancias RDS / Aurora y presión de conexiones, con datos de describe directamente de tu cuenta, nunca un sucedáneo.',

  'cap.metrics.title': 'Panel de métricas en vivo',
  'cap.metrics.body':
    'CPU, peticiones, latencia, tasa de errores y conexiones de RDS, leídos de CloudWatch para el rango que elijas.',
  'cap.topology.title': 'Topología desde tus recursos',
  'cap.topology.body':
    'Un diagrama construido con el estado real de Terraform o llamadas describe de AWS: Route 53 → CloudFront → ALB → ASG → RDS.',
  'cap.modules.title': 'Explorador de módulos de Terraform',
  'cap.modules.body': 'Sube tu módulo .tf y explora entradas, salidas y dependencias con HCL resaltado.',
  'cap.diff.title': 'Comparación de entornos',
  'cap.diff.body': 'Compara dos entornos subidos o conectados en paralelo y ve solo las diferencias que importan.',
  'cap.sandbox.title': 'Sandbox de API',
  'cap.sandbox.body':
    'Envía peticiones reales a través de un proxy del servidor y guarda un historial exacto de lo que llamaste.',
  'cap.cost.title': 'Coste desde Cost Explorer',
  'cap.cost.body':
    'El gasto y la previsión se leen de la API de AWS Cost Explorer cuando el rol de solo lectura la incluye.',

  'how.heading': 'Conecta tu cuenta de AWS en cuatro pasos',
  'how.subtitle':
    'Tú conservas las claves; la consola obtiene una vista revocable de solo lectura. Todo el proceso es deliberadamente sencillo e inspeccionable.',
  'step.1.title': 'Crea tu cuenta',
  'step.1.body': 'Crea una cuenta con tu correo. Aún no hacen falta datos de AWS.',
  'step.2.title': 'Copia tu External ID',
  'step.2.body': 'La consola genera un ID único para pegar en la política de confianza del rol.',
  'step.3.title': 'Crea el rol de solo lectura',
  'step.3.body': 'Usa el enlace de creación rápida de CloudFormation o el fragmento de Terraform: solo acceso de lectura.',
  'step.4.title': 'Verifica y entra en producción',
  'step.4.body': 'Pega el ARN del rol; la consola ejecuta un sts:AssumeRole real antes de mostrar cualquier dato.',
  'how.trust1': 'sts:AssumeRole con una condición ExternalId',
  'how.trust2': 'CloudWatch, describe de EC2/ASG/ELB/RDS y lectura de Cost Explorer',
  'how.trust3': 'Credenciales de corta duración solo en el servidor',

  'security.badge': 'Modelo de seguridad',
  'security.heading': 'Diseñada para recibir una clave de solo lectura',
  'security.subtitle':
    'La consola está diseñada para que el peor caso siga siendo inofensivo. El mínimo privilegio no es un eslogan: es la política de confianza.',
  'security.keys.title': 'Sin claves de acceso, nunca',
  'security.keys.body':
    'Tú creas un rol que confía en la cuenta de la aplicación. Tus claves de larga duración nunca se piden ni se almacenan.',
  'security.externalId.title': 'Vinculación por External ID',
  'security.externalId.body':
    'Se exige un External ID por usuario en la política de confianza, cerrando la brecha del "confused deputy".',
  'security.readonly.title': 'Solo lectura por diseño',
  'security.readonly.body':
    'La política solo concede acciones describe y de lectura: no es posible crear, actualizar ni borrar.',
  'security.shortLived.title': 'Credenciales de corta duración',
  'security.shortLived.body':
    'Las sesiones de AssumeRole se guardan en el servidor, limitadas a tu cuenta, y se descartan al expirar.',
  'security.policyNote': 'Además, una política de solo lectura: CloudWatch, describe de EC2/ASG/ELB/RDS y lectura de Cost Explorer.',

  'faq.heading': 'Preguntas que la gente plantea de verdad',
  'faq.q1': '¿Pedís mis claves de acceso de AWS?',
  'faq.a1':
    'Nunca. Tú creas un rol de IAM de solo lectura que confía en la cuenta de la aplicación con un External ID único. La consola solo recibe credenciales asumidas de corta duración y permanecen en el servidor.',
  'faq.q2': '¿Qué puede leer la consola?',
  'faq.a2':
    'Métricas de CloudWatch, llamadas describe para EC2, Auto Scaling, Elastic Load Balancing y RDS, y Cost Explorer. No hay ninguna acción de escritura en la política.',
  'faq.q3': '¿Qué veo antes de conectar una cuenta?',
  'faq.a3':
    'Un estado vacío honesto en cada pantalla con una acción clara para conectar AWS o subir archivos de Terraform. Nunca se muestran métricas, registros ni costes inventados.',
  'faq.q4': '¿Cómo revoco el acceso?',
  'faq.a4':
    'Elimina el rol o quita la relación de confianza. No hay nada que desinstalar y no se ejecuta ningún agente en tu cuenta.',
  'faq.q5': '¿Funciona en el móvil?',
  'faq.a5':
    'Sí. Cada página está hecha para funcionar desde un plegable de 320 px hasta una pantalla 4K, sin desplazamiento horizontal.',

  'cta.heading': '¿Listo para verlo con tus propios datos?',
  'cta.subtitle': 'Crea una cuenta, conecta un rol de solo lectura y la consola se llenará con tu cuenta real de AWS.',
  'cta.createAccount': 'Crea tu cuenta',
  'cta.github': 'Ver el código en GitHub',

  'footer.brand': 'Three-Tier Console',
  'footer.tagline': 'Una consola abierta y de solo lectura para arquitecturas de tres capas en AWS. Licencia MIT.',
  'footer.product': 'Producto',
  'footer.account': 'Cuenta',
  'footer.resources': 'Recursos',
  'footer.openConsole': 'Abrir consola',
  'footer.accountSettings': 'Ajustes de la cuenta',
  'footer.signIn': 'Iniciar sesión',
  'footer.createAccount': 'Crear cuenta',
  'footer.resetPassword': 'Restablecer contraseña',
  'footer.github': 'Repositorio de GitHub',
  'footer.awsSetup': 'Guía de configuración de AWS',
  'footer.manual': 'Manual de usuario',
  'footer.legal': 'No está afiliada a Amazon Web Services. AWS y los nombres de los servicios son marcas de Amazon.com, Inc.',

  'cookie.title': 'Cookies en este sitio',
  'cookie.body':
    'Usamos cookies esenciales para mantener tu sesión iniciada y recordar tu tema. Sin publicidad ni rastreo de terceros.',
  'cookie.manualLink': 'Leer el manual de usuario',
  'cookie.accept': 'Aceptar todo',
  'cookie.decline': 'Rechazar',

  'auth.backTooltip': 'Volver a la página de bienvenida',
  'auth.back': 'Volver a bienvenida',
  'auth.email': 'Correo electrónico',
  'auth.password': 'Contraseña',
  'auth.emailPlaceholder': 'you@company.com',

  'login.title': 'Iniciar sesión',
  'login.subtitle': 'Accede a la consola, conecta tu cuenta de AWS y gestiona los ajustes.',
  'login.newHere': '¿Eres nuevo?',
  'login.createAccount': 'Crear una cuenta',
  'login.forgot': '¿Olvidaste tu contraseña?',
  'login.remember': 'Recordarme',
  'login.rememberTooltip': 'Mantiene tu sesión iniciada en este dispositivo',
  'login.rememberAria': 'Recordarme en este dispositivo',
  'login.submit': 'Iniciar sesión',
  'login.signingIn': 'Iniciando sesión…',
  'login.tryAgainIn': 'Vuelve a intentarlo en {seconds} s',
  'login.passwordPlaceholder': 'Tu contraseña',
  'login.welcomeBack': 'Bienvenido de nuevo',
  'login.errorGeneric': 'No se pudo iniciar sesión',
  'login.fixFields': 'Corrige los campos resaltados.',
  'login.retryHint': 'Puedes volver a intentarlo en {seconds} s.',
  'login.unverified': 'No pudimos verificar ese envío. Inténtalo de nuevo.',

  'signup.title': 'Crea tu cuenta',
  'signup.subtitle': 'Empezar es gratis. Conecta un rol de AWS de solo lectura cuando quieras.',
  'signup.haveAccount': '¿Ya tienes una cuenta?',
  'signup.signIn': 'Iniciar sesión',
  'signup.fullName': 'Nombre completo',
  'signup.confirmPassword': 'Confirmar contraseña',
  'signup.passwordsMatch': 'Las contraseñas coinciden',
  'signup.agree': 'Acepto los {terms} y la {privacy}.',
  'signup.terms': 'Términos del servicio',
  'signup.privacy': 'Política de privacidad',
  'signup.agreeAria': 'Aceptar los Términos del servicio y la Política de privacidad',
  'signup.agreeTooltip': 'Obligatorio antes de crear una cuenta',
  'signup.submit': 'Crear cuenta',
  'signup.creating': 'Creando cuenta…',
  'signup.termsRequired': 'Acepta los términos para continuar',
  'signup.namePlaceholder': 'Ada Lovelace',
  'signup.passwordPlaceholder': 'Al menos 8 caracteres',
  'signup.confirmPlaceholder': 'Repite tu contraseña',
  'signup.createdVerify': 'Cuenta creada - revisa tu bandeja de entrada',
  'signup.createdVerifyDesc': 'Verifica tu correo y luego conecta tu cuenta de AWS.',
  'signup.created': 'Cuenta creada',
  'signup.createdDesc': 'Siguiente paso: conecta tu cuenta de AWS.',
  'signup.errorGeneric': 'No se pudo crear la cuenta',
  'signup.unverified': 'No pudimos verificar ese envío. Inténtalo de nuevo.',

  'forgot.title': '¿Olvidaste tu contraseña?',
  'forgot.subtitle': 'Introduce tu correo y te enviaremos un enlace de restablecimiento seguro.',
  'forgot.send': 'Enviar enlace',
  'forgot.sentTitle': 'Revisa tu bandeja de entrada',
  'forgot.sentSubtitle': 'Si esa dirección tiene una cuenta, el enlace va de camino.',
  'forgot.sentBody': 'Hemos enviado un enlace de restablecimiento a {email}.',
  'forgot.demoNote': ' (Modo demo: no se envía ningún correo real.)',
  'forgot.backToSignIn': 'Volver a iniciar sesión',
  'forgot.errorGeneric': 'No se pudo enviar el correo de restablecimiento',

  'reset.title': 'Establece una nueva contraseña',
  'reset.subtitle': 'Elige una contraseña fuerte que no hayas usado antes.',
  'reset.newPassword': 'Nueva contraseña',
  'reset.confirmPassword': 'Confirmar contraseña',
  'reset.update': 'Actualizar contraseña',
  'reset.updating': 'Actualizando…',
  'reset.invalid':
    'Este enlace de restablecimiento no es válido o ha caducado. Solicita uno nuevo desde la página de inicio de sesión.',
  'reset.success': 'Contraseña actualizada',
  'reset.errorGeneric': 'No se pudo actualizar la contraseña',
  'reset.passwordPlaceholder': 'Al menos 8 caracteres',
  'reset.confirmPlaceholder': 'Repite tu contraseña',

  'verify.title': 'Verifica tu correo',
  'verify.subtitle': 'Un paso rápido para desbloquear el panel.',
  'verify.bodyWithEmail':
    'Hemos enviado un enlace de verificación a {email}. Ábrelo en este navegador para terminar el registro.',
  'verify.bodyNoEmail': 'Hemos enviado un enlace de verificación. Ábrelo en este navegador para terminar el registro.',
  'verify.demoNote': 'Modo demo: no se envía ningún correo real - ya puedes continuar.',
  'verify.checkSpam': '¿No lo recibiste? Revisa el spam o reenvíalo abajo.',
  'verify.resend': 'Reenviar correo',
  'verify.resending': 'Reenviando…',
  'verify.sent': 'Correo de verificación enviado',
  'verify.continue': 'Continuar al panel',
  'verify.errorGeneric': 'No se pudo reenviar el correo',

  'demo.title': 'Solo cuentas locales.',
  'demo.body':
    'Supabase no está configurado, así que las cuentas se guardan solo en este navegador. Define {url} y {key} para habilitar los flujos reales de correo y restablecimiento de contraseña.',

  'magic.tooltip': 'Inicia sesión con un enlace de un solo uso en lugar de una contraseña',
  'magic.open': 'Envíame un enlace de acceso',
  'magic.emailLabel': 'Correo para el enlace de acceso',
  'magic.send': 'Enviar enlace',
  'magic.sending': 'Enviando…',
  'magic.sentTitle': 'Revisa tu bandeja de entrada',
  'magic.sentBody':
    'Si existe una cuenta para {email}, el enlace de acceso va de camino. Caduca pronto, así que úsalo enseguida.',
  'magic.errorGeneric': 'No se pudo enviar el enlace',

  'notFound.title': 'Página no encontrada',
  'notFound.body':
    'La página que buscas no existe o puede haberse movido. Vuelve a la página de bienvenida o inicia sesión para acceder a la consola.',
  'notFound.home': 'Volver al inicio',
  'notFound.signIn': 'Iniciar sesión',

  'doc.landing': 'Consola AWS de tres capas - entiende y opera tu arquitectura',
  'doc.login': 'Iniciar sesión · Three-Tier Console',
  'doc.signup': 'Crear cuenta · Three-Tier Console',
  'doc.forgot': 'Restablecer contraseña · Three-Tier Console',
  'doc.reset': 'Nueva contraseña · Three-Tier Console',
  'doc.verify': 'Verifica tu correo · Three-Tier Console',
  'doc.notFound': 'Página no encontrada · Three-Tier Console',
};
