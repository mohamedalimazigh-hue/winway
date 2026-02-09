import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMCQQuestions, MCQQuestion } from './admin/mcq';
import { getLevels, Level } from './admin/levels';

export type QuizStageType = 'mcq' | 'image_letters' | 'image_words';

export type QuizOption = {
  id: string;
  text: string;
  isCorrect?: boolean;
};

export type QuizStage = {
  id: number;
  type: QuizStageType;
  reward: number;
  question?: string; // For MCQ
  image?: string; // For all types if needed
  options?: QuizOption[]; // For MCQ
  answer?: string; // For image_letters (the correct word)
  words?: string[]; // For image_words (the shuffled words to arrange)
  correctOrder?: string[]; // For image_words (the correct order)
};

export type DailyQuizConfig = {
  date: string; // YYYY-MM-DD
  stages: QuizStage[];
};

// Helper prefix for storage

const DAILY_QUIZ_STORAGE_PREFIX = 'DAILY_QUIZ_GENERATED_V5_';

export async function getDailyQuizForDate(dateStr: string): Promise<DailyQuizConfig | null> {
  try {
    const storageKey = DAILY_QUIZ_STORAGE_PREFIX + dateStr;
    const cached = await AsyncStorage.getItem(storageKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    // Generate new quiz if not found
    return await generateDailyQuiz(dateStr);
  } catch (e) {
    console.error('Error fetching daily quiz:', e);
    return null;
  }
}

async function generateDailyQuiz(dateStr: string): Promise<DailyQuizConfig> {
  const mcqQuestions = await getMCQQuestions();
  const activeMCQ = mcqQuestions.filter(q => q.isActive);
  
  const levels = await getLevels();
  const activeLevels = levels.filter(l => l.isActive); // These are mostly image_letters type

  const stages: QuizStage[] = [];

  // Target: 5 stages. Let's aim for a mix.
  // E.g. 3 MCQs, 2 Image/Levels.
  
  const selectedMCQ: MCQQuestion[] = [];
  const selectedLevels: Level[] = [];

  // Randomly pick MCQs
  const shuffledMCQ = [...activeMCQ].sort(() => 0.5 - Math.random());
  for (const q of shuffledMCQ) {
    if (selectedMCQ.length < 3) {
      selectedMCQ.push(q);
    }
  }

  // Randomly pick Levels
  const shuffledLevels = [...activeLevels].sort(() => 0.5 - Math.random());
  for (const l of shuffledLevels) {
    if (selectedLevels.length < 2) {
      selectedLevels.push(l);
    }
  }

  // If we don't have enough levels, fill with more MCQs
  if (selectedLevels.length < 2) {
     for (const q of shuffledMCQ) {
         if (!selectedMCQ.includes(q) && selectedMCQ.length + selectedLevels.length < 5) {
             selectedMCQ.push(q);
         }
     }
  }

  // Combine and shuffle order
  const combined = [
      ...selectedMCQ.map(q => ({type: 'mcq' as const, data: q})),
      ...selectedLevels.map(l => ({type: 'image_letters' as const, data: l}))
  ].sort(() => 0.5 - Math.random());

  // Map to QuizStage
  combined.forEach((item, index) => {
      if (item.type === 'mcq') {
          const q = item.data as MCQQuestion;
          stages.push({
              id: index + 1,
              type: 'mcq',
              reward: 10, // Standard reward
              question: q.question,
              options: q.options.map((opt, idx) => ({
                  id: String(idx),
                  text: opt,
                  isCorrect: idx === q.correctIndex
              }))
          });
      } else {
          const l = item.data as Level;
          stages.push({
              id: index + 1,
              type: 'image_letters',
              reward: 15, // Slightly higher for image games
              image: l.imageKey || l.imageUrl,
              answer: l.correctAnswer
          });
          // Fix for local images if needed:
          // In DailyQuizScreen, <Image source={{uri: stage.image}} ... /> expects URI.
          // If level uses local assets (require), we can't easily serialize it here.
          // Ideally we should use the same Image resolver as the games.
      }
  });

  // If we still have less than 5 stages (e.g. no data at all), use fallback mock data
  if (stages.length < 5) {
      // Fallback to static mock if generation failed to produce enough
      console.warn('Not enough content for Daily Quiz, using fallback.');
      return getFallbackQuiz(dateStr);
  }

  const quizConfig: DailyQuizConfig = {
      date: dateStr,
      stages
  };

  // Save to storage
  await AsyncStorage.setItem(DAILY_QUIZ_STORAGE_PREFIX + dateStr, JSON.stringify(quizConfig));
  
  return quizConfig;
}

function getFallbackQuiz(dateStr: string): DailyQuizConfig {
    return {
        date: dateStr,
        stages: [
            {
                id: 1,
                type: 'mcq',
                reward: 10,
                question: 'ما هي عاصمة تونس؟',
                options: [
                  {id: 'a', text: 'صفاقس', isCorrect: false},
                  {id: 'b', text: 'تونس', isCorrect: true},
                  {id: 'c', text: 'سوسة', isCorrect: false},
                ],
            },
            {
                id: 2,
                type: 'mcq',
                reward: 10,
                question: 'كم عدد أيام الأسبوع؟',
                options: [
                  {id: 'a', text: '5', isCorrect: false},
                  {id: 'b', text: '6', isCorrect: false},
                  {id: 'c', text: '7', isCorrect: true},
                ],
            },
             {
                id: 3,
                type: 'mcq',
                reward: 10,
                question: '1 + 1 = ?',
                options: [
                  {id: 'a', text: '11', isCorrect: false},
                  {id: 'b', text: '2', isCorrect: true},
                  {id: 'c', text: '3', isCorrect: false},
                ],
            },
             {
                id: 4,
                type: 'mcq',
                reward: 10,
                question: 'لون السماء؟',
                options: [
                  {id: 'a', text: 'أزرق', isCorrect: true},
                  {id: 'b', text: 'أحمر', isCorrect: false},
                  {id: 'c', text: 'أخضر', isCorrect: false},
                ],
            },
             {
                id: 5,
                type: 'mcq',
                reward: 10,
                question: 'حيوان يطير؟',
                options: [
                  {id: 'a', text: 'فيل', isCorrect: false},
                  {id: 'b', text: 'عصفور', isCorrect: true},
                  {id: 'c', text: 'قط', isCorrect: false},
                ],
            },
        ]
    };
}
