import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type LanguageType = 'ar' | 'fr' | 'tn';

export type PeoplesChoiceQuestion = {
  id: string;
  text: string;
  A: string;
  B: string;
  isActive: boolean;
  language: LanguageType;
};

export type PeoplesChoiceChallenge = {
  id: string;
  title: string;
  questions: PeoplesChoiceQuestion[];
  createdAt?: string;
};

const STORAGE_KEY = 'LOCAL_PEOPLES_CHOICE_CHALLENGES';

function makeSeedChallenge(lang: LanguageType, title: string): PeoplesChoiceChallenge {
  const basePairs = [
    lang === 'tn'
      ? ['القهوة: بسكّر والا بلا سكّر؟', 'بسّكر', 'بلا سكّر']
      : ['القهوة: بسكر ولا بلا سكر؟', 'بسكر', 'بلا سكر'],
    lang === 'tn'
      ? ['البحّر والا الجبل؟', 'البحّر', 'الجبل']
      : ['البحر ولا الجبل؟', 'البحر', 'الجبل'],
    lang === 'tn'
      ? ['الصباح والا الليل؟', 'الصباح', 'الليل']
      : ['الصباح ولا الليل؟', 'الصباح', 'الليل'],
    lang === 'tn'
      ? ['الصيف والا الشتا؟', 'الصيف', 'الشتا']
      : ['الصيف ولا الشتاء؟', 'الصيف', 'الشتاء'],
    lang === 'tn'
      ? ['الدار والا الخرجة؟', 'الدار', 'الخرجة']
      : ['البيت ولا الخروج؟', 'البيت', 'الخروج'],
    ['Android ولا iPhone؟', 'Android', 'iPhone'],
    lang === 'tn'
      ? ['خدمة حرّة والا وظيفة؟', 'خدمة حرّة', 'وظيفة']
      : ['عمل حر ولا وظيفة؟', 'عمل حر', 'وظيفة'],
    lang === 'tn'
      ? ['الفلوس والا الراحة؟', 'فلوس', 'راحة']
      : ['المال ولا الراحة؟', 'المال', 'الراحة'],
    lang === 'tn'
      ? ['الواقع والا الخيال؟', 'واقع', 'خيال']
      : ['الواقع ولا الخيال؟', 'الواقع', 'الخيال'],
    lang === 'tn'
      ? ['الآتاي والا القهوة؟', 'آتاي', 'قهوة']
      : ['شاي ولا قهوة؟', 'شاي', 'قهوة'],
    lang === 'tn'
      ? ['السفر والا القعدة؟', 'سفر', 'قعدة']
      : ['سفر ولا بقاء؟', 'سفر', 'بقاء'],
    lang === 'tn'
      ? ['مطالعة والا تفرّج؟', 'مطالعة', 'تفرّج']
      : ['مطالعة ولا أفلام؟', 'مطالعة', 'أفلام'],
    lang === 'tn'
      ? ['كرهبّة والا بسكليت؟', 'كرهبّة', 'بسكليت']
      : ['سيارة ولا دراجة؟', 'سيارة', 'دراجة'],
    lang === 'tn'
      ? ['كرة والا باسكيت؟', 'كرة', 'باسكيت']
      : ['كرة قدم ولا كرة سلة؟', 'كرة قدم', 'كرة سلة'],
    lang === 'tn'
      ? ['كوميدي والا أكشن؟', 'كوميدي', 'أكشن']
      : ['كوميديا ولا أكشن؟', 'كوميديا', 'أكشن'],
    lang === 'tn'
      ? ['بيزا والا برڨر؟', 'بيزا', 'برڨر']
      : ['بيتزا ولا برغر؟', 'بيتزا', 'برغر'],
    lang === 'tn'
      ? ['تفّاح والا موز؟', 'تفّاح', 'موز']
      : ['تفاح ولا موز؟', 'تفاح', 'موز'],
    lang === 'tn'
      ? ['موسيقى هاديّة والا صاخبة؟', 'هاديّة', 'صاخبة']
      : ['موسيقى هادئة ولا صاخبة؟', 'هادئة', 'صاخبة'],
    lang === 'tn'
      ? ['ريستو والا طبخ الدار؟', 'ريستو', 'طبخ الدار']
      : ['مطاعم ولا طبخ في البيت؟', 'مطاعم', 'طبخ البيت'],
    lang === 'tn'
      ? ['قراية والا كتابة؟', 'قراية', 'كتابة']
      : ['قراءة ولا كتابة؟', 'قراءة', 'كتابة'],
  ];
  const questions: PeoplesChoiceQuestion[] = [];
  for (let i = 0; i < 50; i++) {
    const p = basePairs[i % basePairs.length];
    questions.push({
      id: `pcq_${i + 1}`,
      text: `${p[0]}`,
      A: `${p[1]}`,
      B: `${p[2]}`,
      isActive: true,
      language: lang,
    });
  }
  return {
    id: lang === 'tn' ? 'pcc_tn_1' : 'pcc_ar_1',
    title,
    questions,
    createdAt: new Date().toISOString(),
  };
}

export async function getChallenges(): Promise<PeoplesChoiceChallenge[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    let challenges: PeoplesChoiceChallenge[] = json != null ? JSON.parse(json) : [];
    if (challenges.length === 0) {
      challenges = [
        makeSeedChallenge('ar', 'Kif Ness - AR'),
        makeSeedChallenge('tn', 'Kif Ness - TN'),
      ];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
    } else {
      let needsSave = false;
      // Add default language for legacy data
      challenges = challenges.map(c => ({
        ...c,
        questions: (c.questions || []).map(q => {
          if (!('language' in q) || !q.language) {
            needsSave = true;
            return {...q, language: 'ar'};
          }
          return q;
        })
      }));
      // Ensure TN challenge exists
      const hasTN = challenges.some(c => c.id.startsWith('pcc_tn_') || (c.questions || []).some(q => q.language === 'tn'));
      if (!hasTN) {
        challenges.push(makeSeedChallenge('tn', 'Kif Ness - TN'));
        needsSave = true;
      }
      if (needsSave) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
      }
    }
    return challenges;
  } catch {
    return [];
  }
}

export async function addChallenge(title: string): Promise<string> {
  const challenges = await getChallenges();
  const newChallenge: PeoplesChoiceChallenge = {
    id: uuidv4(),
    title,
    questions: [],
    createdAt: new Date().toISOString(),
  };
  challenges.push(newChallenge);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
  return newChallenge.id;
}

export async function deleteChallenge(id: string): Promise<void> {
  const challenges = await getChallenges();
  const filtered = challenges.filter(c => c.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export async function getChallenge(id: string): Promise<PeoplesChoiceChallenge | undefined> {
  const challenges = await getChallenges();
  return challenges.find(c => c.id === id);
}

export async function addQuestion(challengeId: string, q: Omit<PeoplesChoiceQuestion, 'id'>): Promise<string> {
  const challenges = await getChallenges();
  const idx = challenges.findIndex(c => c.id === challengeId);
  if (idx === -1) return '';
  const newQ = { ...q, id: uuidv4() };
  challenges[idx].questions.push(newQ);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
  return newQ.id;
}

export async function updateQuestion(challengeId: string, questionId: string, data: Partial<PeoplesChoiceQuestion>): Promise<void> {
  const challenges = await getChallenges();
  const cIdx = challenges.findIndex(c => c.id === challengeId);
  if (cIdx === -1) return;
  const qIdx = challenges[cIdx].questions.findIndex(q => q.id === questionId);
  if (qIdx === -1) return;
  challenges[cIdx].questions[qIdx] = { ...challenges[cIdx].questions[qIdx], ...data };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
}

export async function deleteQuestion(challengeId: string, questionId: string): Promise<void> {
  const challenges = await getChallenges();
  const cIdx = challenges.findIndex(c => c.id === challengeId);
  if (cIdx === -1) return;
  challenges[cIdx].questions = challenges[cIdx].questions.filter(q => q.id !== questionId);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
}
