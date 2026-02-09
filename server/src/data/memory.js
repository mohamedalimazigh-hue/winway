export const MEMORY_THEMES = {
    fruits: ['🍎', '🍌', '🍇', '🍉', '🍓', '🍒', '🍑', '🍍', '🥥', '🥝', '🥭', '🥑', '🍐', '🍋', '🍊'],
    animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵'],
    sports: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🥊', '⛳', '⛸️', '🎣'],
    objects: ['⌚', '📱', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💽', '💾', '💿', '📷', '📹'],
    flags: ['🇹🇳', '🇩🇿', '🇲🇦', '🇪🇬', '🇸🇦', '🇦🇪', '🇶🇦', '🇰🇼', '🇵🇸', '🇯🇴', '🇱🇧', '🇮🇶', '🇴🇲', '🇧🇭', '🇸🇾'],
    delice: [
      'danao_bottle', // Using string keys instead of requires for server side
      'delice_vanilla',
      'delice_choco',
      'delice_strawberry',
      'delice_peach'
    ],
  };
  
  const THEME_KEYS = Object.keys(MEMORY_THEMES);
  
  export const MEMORY_LEVELS = Array.from({length: 50}, (_, i) => {
      const levelNum = i + 1;
      let pairs = 4;
      let time = 30;
  
      // Difficulty Progression
      if (levelNum <= 10) {
          pairs = 4 + Math.floor((levelNum - 1) / 3); 
          time = 30 + (pairs - 4) * 5;
      } else if (levelNum <= 20) {
          pairs = 6 + Math.floor((levelNum - 11) / 2);
          time = 40 + (pairs - 6) * 5;
      } else if (levelNum <= 30) {
          pairs = 8 + Math.floor((levelNum - 21) / 2);
          time = 50 + (pairs - 8) * 4;
      } else if (levelNum <= 40) {
          pairs = 10 + Math.floor((levelNum - 31) / 3);
          time = 60 + (pairs - 10) * 3;
      } else {
          pairs = 12;
          time = 60 - (levelNum - 41);
      }
  
      if (pairs > 12) {pairs = 12;}
  
      return {
          id: `mem_lvl_${levelNum}`,
          order: levelNum,
          pairsCount: pairs,
          timeLimit: Math.max(20, time),
          reward: 10 + Math.floor(levelNum / 5) * 5,
          theme: THEME_KEYS[i % THEME_KEYS.length],
          isActive: true,
      };
  });
