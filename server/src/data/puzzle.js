export const PUZZLE_LEVELS = [
    // Level 1: 3x3 (Easy) - Animal
    {
      id: 'puz_1',
      theme: 'animals',
      imageKey: 'cheval', // From imageRegistry
      gridSize: 3,
      timeLimit: 60,
      rewardCoins: 50,
      isActive: true,
      order: 1
    },
    // Level 2: 3x3 (Easy) - Flag
    {
      id: 'puz_2',
      theme: 'flags',
      imageKey: 'tunisia',
      gridSize: 3,
      timeLimit: 60,
      rewardCoins: 50,
      isActive: true,
      order: 2
    },
    // Level 3: 4x4 (Medium) - Car
    {
      id: 'puz_3',
      theme: 'cars',
      imageKey: 'bmw',
      gridSize: 4,
      timeLimit: 90,
      rewardCoins: 100,
      isActive: true,
      order: 3
    },
    // Level 4: 4x4 (Medium) - Landmark
    {
      id: 'puz_4',
      theme: 'landmarks',
      imageKey: 'france', // Using france flag as placeholder or france image if available
      gridSize: 4,
      timeLimit: 80,
      rewardCoins: 100,
      isActive: true,
      order: 4
    },
     // Level 5: 5x5 (Hard)
     {
      id: 'puz_5',
      theme: 'animals',
      imageKey: 'dog',
      gridSize: 5,
      timeLimit: 120,
      rewardCoins: 150,
      isActive: true,
      order: 5
    },
  ];
