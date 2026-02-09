export type JalalContext =
  | 'login'
  | 'daily_reward'
  | 'timeout'
  | 'win'
  | 'lose'
  | 'ad'
  | 'coins'
  | 'empty'
  | 'live_idle'
  | 'live_active'
  | 'live_win'
  | 'game';

export const JALAL_ENABLED = true;

const AR: Record<JalalContext, string[]> = {
  game: [
    'ركّز مليح! كل حركة بحسابها 😉',
    'ديليس معاك! الطاقة والانتعاش 🥛',
    'يا بطل! ورّينا مهاراتك 🔥',
    'العب بذكاء واربح برشة نقاط 🌟'
  ],
  login: [
    'وينك يا غالي! ❤️ التطبيق من غيرك ظلام، هيّا شعّل اللعب 🔥',
    'يا مرحبا يا مرحبا! 🌹 ليك وحشة كبيرة، إيجا نربحو شوية جوائز 🎁',
    'أهلاً بالزين! 🤩 WinWay يستنّى فيك، حضّر روحك للربح 🚀',
    'على سلامتك! 🇹🇳 نورتنا، المرة هذي الربحة مضمونة بقدرة ربي 💪'
  ],
  daily_reward: ['اليوم زادة حظك معانا! 🎁 ما تنساش مكافأتك', 'يا معلم! هديتك اليوم حاضرة، إيجا هزها 😉', 'صباح الخير والربح! مكافأة اليوم تستنى فيك'],
  timeout: ['الوقت وفّى يا بطل... تحب نكمّلو؟ 😉', 'خسارة! الوقت سبقك، أما ما يسالش عاود حاول', 'ما تيأسش! الوقت قصير أما إنت أذكى 🧠'],
  win: ['يعطيك الصحة! الشبكة ولّات نار 🔥', 'معلّم! راك طيّرت عليهم الكل 💪', 'برافو! المستوى الجاي أسهل عليك 😉', 'يا عيني عليك! ذكاء خارق ما شاء الله'],
  lose: ['ما عليك، نعاودوها أقوى 💪', 'طيحة وتقوم! المرة الجاية تجيبها صحيحة', 'ما تيأسش، حتى الأبطال يخسرو ساعات 😉', 'ركّز مليح المرة الجاية، الإجابة كانت قريبة!'],
  ad: ['تحب نعاونك؟ إعلان صغير ونكملو 🚀', 'تفرج في إعلان وخذ فرصة ثانية، ما تخسر شيء 😉', 'زيد في رصيدك بلاش! تفرج واربح'],
  coins: ['صحّة! تم إضافة الكوينات لرصيدك 💰', 'فلوسك زادت! استعملهم بذكاء 😉'],
  empty: ['ما فماش بيانات توة، ارجع مبعد 😉'],
  live_idle: ['شكون قالها أول؟ ركّزوا معايا 👀', 'المنشّط يحضّر في روحه... سخّن صوابعك! 🔥'],
  live_active: ['شدّ مخّك! 🧠 الإجابة ساهلة برشة', 'يا ترى شكون باش يجاوب قبل؟ 😉', 'هيّا يا أبطال، وريونا الذكاء!'],
  live_win: ['صاروخ ما شاء الله! 🚀 مبروك للفائز', 'بالضبط! جبتها في الصميم 👌', 'صحيت! إجابة صحيحة وسريعة'],
};

const FR: Record<JalalContext, string[]> = {
  login: [
    'Ayya bienvenue ! Le nouveau Jalal est là avec des cadeaux 🎁',
    'Salut champion ! Prêt pour le challenge ? 🔥',
    'Te revoilà ! On t\'attendait pour commencer la partie 🚀',
    'Bienvenue sur WinWay ! Connecte-toi et gagne 😉'
  ],
  daily_reward: ['Ton cadeau du jour est prêt 🎁', 'Toujours au top ! Prends ta récompense'],
  timeout: ['Temps écoulé… On continue ? 😉'],
  win: ['Bravo ! Le prochain niveau sera plus simple', 'Excellent ! Continue comme ça'],
  lose: ["Pas grave ! On retente et c'est bon", 'Concentre-toi un peu, le prochain est plus dur'],
  ad: ['Regarde une pub pour une récompense'],
  coins: ['Des pièces ont été ajoutées à ton solde'],
  empty: ["Pas de données pour l'instant, reviens plus tard"],
  live_idle: ["L'animateur se prépare... Attends un peu 😉", "Chauffe tes doigts, ça va commencer !"],
  live_active: ["Concentre-toi !", "C'est presque ça 😉", "Allez champion, devine !"],
  live_win: ["On l'a trouvé ! 🎉", "Quelle rapidité !", "Félicitations au gagnant !"],
  game: ["Concentre-toi !", "Délice te donne de l'énergie 🥛", "Montre-nous tes talents ! 🔥"],
};

export function getJalalMessage(ctx: JalalContext, lang: 'ar' | 'fr'): string {
  const pool = lang === 'ar' ? AR[ctx] : FR[ctx];
  if (!pool || pool.length === 0) {return '';}
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}

