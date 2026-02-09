import pg from 'pg';
import bcrypt from 'bcryptjs';

export async function createAdapter() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn('DATABASE_URL not set. Falling back to in-memory adapter.');
    return createMemoryAdapter();
  }
  const pool = new pg.Pool({connectionString: url});
  await ensureSchema(pool);
  return createPgAdapter(pool);
}

async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      username TEXT NOT NULL,
      coins INTEGER DEFAULT 0,
      total_score INTEGER DEFAULT 0,
      role TEXT DEFAULT 'user',
      referral_code TEXT UNIQUE,
      referred_by TEXT REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS themes (
      id TEXT PRIMARY KEY,
      language TEXT,
      name TEXT NOT NULL,
      image_key TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0,
      is_premium BOOLEAN DEFAULT FALSE
    );
    CREATE TABLE IF NOT EXISTS levels (
      id TEXT PRIMARY KEY,
      theme_id TEXT REFERENCES themes(id),
      level_number INTEGER NOT NULL,
      image_key TEXT,
      image_url TEXT,
      correct_answer TEXT NOT NULL,
      letters TEXT NOT NULL,
      reward_coins INTEGER DEFAULT 10,
      difficulty TEXT DEFAULT 'easy',
      language TEXT DEFAULT 'ar',
      is_active BOOLEAN DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS sponsor_games (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      is_active BOOLEAN DEFAULT FALSE,
      created_at BIGINT,
      config: JSONB DEFAULT '{}'::jsonb
    );
    CREATE TABLE IF NOT EXISTS farm_regions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      image_url TEXT,
      is_locked BOOLEAN DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS farm_levels (
      id TEXT PRIMARY KEY,
      region_id TEXT REFERENCES farm_regions(id),
      level_number INTEGER NOT NULL,
      type TEXT NOT NULL, -- memory, puzzle, quiz, word_image
      config JSONB DEFAULT '{}'::jsonb,
      reward_coins INTEGER DEFAULT 10,
      reward_stars INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS challenge_questions (
      id TEXT PRIMARY KEY,
      theme_id TEXT REFERENCES themes(id),
      type TEXT NOT NULL, -- mcq, image_word, puzzle, memory
      data JSONB DEFAULT '{}'::jsonb,
      time_limit INTEGER DEFAULT 30,
      created_at BIGINT
    );
    CREATE TABLE IF NOT EXISTS titles (
      id TEXT PRIMARY KEY,
      name_ar TEXT NOT NULL,
      name_fr TEXT,
      category TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      conditions JSONB DEFAULT '{}'::jsonb,
      is_active BOOLEAN DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS user_titles (
      user_id TEXT REFERENCES users(id),
      title_id TEXT REFERENCES titles(id),
      earned_at BIGINT,
      is_active BOOLEAN DEFAULT FALSE,
      PRIMARY KEY (user_id, title_id)
    );
    CREATE TABLE IF NOT EXISTS delice_qr_batches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      product_type TEXT NOT NULL,
      max_scans_per_user INTEGER DEFAULT 1,
      valid_until BIGINT,
      created_at BIGINT,
      secret_key TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS delice_qr_scans (
      id SERIAL PRIMARY KEY,
      user_id TEXT REFERENCES users(id),
      batch_id TEXT REFERENCES delice_qr_batches(id),
      token_unique_id TEXT NOT NULL,
      scanned_at BIGINT,
      UNIQUE(user_id, token_unique_id) -- Prevent same user scanning same code twice
    );
    -- New table for level-specific unlocks
    CREATE TABLE IF NOT EXISTS delice_level_unlocks (
      user_id TEXT REFERENCES users(id),
      category TEXT NOT NULL,
      level_id TEXT NOT NULL,
      unlocked_until BIGINT,
      created_at BIGINT,
      PRIMARY KEY (user_id, category, level_id)
    );
    -- Legacy table (kept for backward compatibility if needed, but we use the new one)
    CREATE TABLE IF NOT EXISTS delice_user_unlocks (
      user_id TEXT REFERENCES users(id),
      category TEXT NOT NULL,
      unlocked_until BIGINT, -- NULL for permanent
      created_at BIGINT,
      PRIMARY KEY (user_id, category)
    );

    -- Add Facebook columns if not exist
    ALTER TABLE users ADD COLUMN IF NOT EXISTS facebook_follow_reward_claimed BOOLEAN DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS facebook_follow_verified_at BIGINT;

    -- Add Email Verification columns
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at BIGINT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verification_token TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_token_expires_at BIGINT;
  `);
}

function uuid() {
  return 'srv_' + Math.random().toString(36).slice(2);
}

function createMemoryAdapter() {
  const state = {
    users: {
        'u_mock1': { id: 'u_mock1', username: 'Youssef T.', email: 'youssef@test.com', coins: 5200, total_score: 28500, role: 'user', password_hash: 'mock' },
        'u_mock2': { id: 'u_mock2', username: 'Sarra B.', email: 'sarra@test.com', coins: 4100, total_score: 24200, role: 'user', password_hash: 'mock' },
        'u_mock3': { id: 'u_mock3', username: 'Amine K.', email: 'amine@test.com', coins: 3800, total_score: 21500, role: 'user', password_hash: 'mock' },
        'u_mock4': { id: 'u_mock4', username: 'Leila M.', email: 'leila@test.com', coins: 3200, total_score: 19800, role: 'user', password_hash: 'mock' },
        'u_mock5': { id: 'u_mock5', username: 'Ahmed R.', email: 'ahmed@test.com', coins: 2500, total_score: 16400, role: 'user', password_hash: 'mock' },
        'u_mock6': { id: 'u_mock6', username: 'Mariem H.', email: 'mariem@test.com', coins: 1900, total_score: 14200, role: 'user', password_hash: 'mock' },
        'u_mock7': { id: 'u_mock7', username: 'Karim S.', email: 'karim@test.com', coins: 1500, total_score: 11500, role: 'user', password_hash: 'mock' },
        'u_mock8': { id: 'u_mock8', username: 'Nour E.', email: 'nour@test.com', coins: 1200, total_score: 9800, role: 'user', password_hash: 'mock' },
        'u_mock9': { id: 'u_mock9', username: 'Omar Z.', email: 'omar@test.com', coins: 850, total_score: 7500, role: 'user', password_hash: 'mock' },
        'u_mock10': { id: 'u_mock10', username: 'Hela F.', email: 'hela@test.com', coins: 600, total_score: 5200, role: 'user', password_hash: 'mock' },
    },
    themes: {},
    levels: {},
    sponsor_games: {
        'delice_quiz': {
            id: 'delice_quiz',
            name: 'Delice Danone Quiz',
            type: 'quiz',
            isActive: true,
            created_at: Date.now(),
            config: {
                questions: [
                    {
                        question: 'ما هو المكون الأساسي لمنتج Danup؟',
                        options: ['الحليب', 'الماء', 'العصير', 'الشاي'],
                        answer: 'الحليب'
                    },
                    {
                        question: 'في أي عام تأسست شركة Delice؟',
                        options: ['1970', '1978', '1985', '1990'],
                        answer: '1978'
                    }
                ]
            }
        },
        'delice_memory': {
            id: 'delice_memory',
            name: 'Delice Memory Challenge',
            type: 'memory',
            isActive: true,
            created_at: Date.now(),
            config: {
                images: ['delice_danup', 'delice_mamzouj', 'delice_yoghurt', 'delice_cheese']
            }
        },
        'ooredoo_quiz': {
            id: 'ooredoo_quiz',
            name: 'Ooredoo Mega Quiz',
            type: 'quiz',
            isActive: true,
            created_at: Date.now(),
            config: {
                questions: [
                    {
                        question: 'ما هو شعار Ooredoo؟',
                        options: ['Give life', 'Upgrade your world', 'Connect', 'Hello'],
                        answer: 'Upgrade your world'
                    }
                ]
            }
        },
        'coca_puzzle': {
            id: 'coca_puzzle',
            name: 'Coca Cola Puzzle',
            type: 'puzzle',
            isActive: false,
            created_at: Date.now(),
            config: {}
        },
        'tt_memory': {
            id: 'tt_memory',
            name: 'Tunisie Telecom Memory',
            type: 'memory',
            isActive: true,
            created_at: Date.now(),
            config: {
                images: ['tt_logo', 'tt_sim', 'tt_router', 'tt_shop']
            }
        }
    },
    farm_regions: {
      rg1: { id: 'rg1', name: 'منطقة الشمال', sort_order: 1, image_url: '', is_locked: false },
      rg2: { id: 'rg2', name: 'منطقة الوسط', sort_order: 2, image_url: '', is_locked: true },
      rg3: { id: 'rg3', name: 'منطقة الجنوب', sort_order: 3, image_url: '', is_locked: true },
    },
    farm_levels: {
      fl1: {
        id: 'fl1',
        region_id: 'rg1',
        level_number: 1,
        type: 'quiz',
        config: {
          question: 'شنوّة المنتج الأشهر من Délice؟',
          options: ['Danup', 'Sidi Ali', 'Fanta', 'Pasta'],
          answer: 'Danup'
        },
        reward_coins: 20,
        reward_stars: 1
      }
    },
    challenge_questions: {},
    titles: {
        't_novice': {
            id: 't_novice',
            name_ar: 'مبتدئ',
            name_fr: 'Novice',
            category: 'progress',
            icon: 'seedling',
            color: '#4ade80',
            conditions: { type: 'signup' },
            is_active: true
        },
        't_jalel': {
            id: 't_jalel',
            name_ar: 'صديق جلال',
            name_fr: 'Jalel Friend',
            category: 'jalel',
            icon: 'face-smile',
            color: '#facc15',
            conditions: { type: 'manual' },
            is_active: true
        }
    },
    user_titles: {},
    admin_settings: {},
    delice_qr_batches: {},
    delice_qr_scans: [], // Array for scans
    delice_user_unlocks: {}
  };
  return {
    // Auth
    async findUserByEmail(email) {
      return Object.values(state.users).find(u => u.email === email) || null;
    },
    async findUserByReferralCode(code) {
      return Object.values(state.users).find(u => u.referralCode === code) || null;
    },
    async getAllUsers() {
      return Object.values(state.users);
    },
    async createUser({email, password, username, referralCode, referredBy}) {
      const id = uuid();
      const password_hash = bcrypt.hashSync(password, 10);
      const user = {
          id, email, password_hash, username, 
          coins: 0, total_score: 0, role: 'user', completed_levels: '[]',
          referralCode: referralCode || null,
          referredBy: referredBy || null
      };
      state.users[id] = user;
      return user;
    },
    async getUserById(id) {return state.users[id] || null;},
    async updateUser(id, data) {
      if (!state.users[id]) return null;
      Object.assign(state.users[id], data); 
      return state.users[id];
    },
    async addCoins(id, amount) {
      if (state.users[id]) {
        state.users[id].coins = (state.users[id].coins || 0) + amount;
        return state.users[id];
      }
      return null;
    },

    // Image Word
    async getThemes() {return Object.values(state.themes);},
    async addTheme(data) {const id = uuid(); state.themes[id] = {id, ...data}; return state.themes[id];},
    async updateTheme(id, data) {Object.assign(state.themes[id], data); return state.themes[id];},
    async deleteTheme(id) {delete state.themes[id];},
    async getLevels(themeId) {return Object.values(state.levels).filter(l => !themeId || l.theme_id === themeId);},
    async addLevel(data) {const id = uuid(); state.levels[id] = {id, ...data}; return state.levels[id];},
    async updateLevel(id, data) {Object.assign(state.levels[id], data); return state.levels[id];},
    async deleteLevel(id) {delete state.levels[id];},

    // Sponsor Games
    async getSponsorGames() { return Object.values(state.sponsor_games); },
    async addSponsorGame(data) { const id = uuid(); state.sponsor_games[id] = {id, ...data}; return state.sponsor_games[id]; },
    async updateSponsorGame(id, data) { Object.assign(state.sponsor_games[id], data); return state.sponsor_games[id]; },
    async deleteSponsorGame(id) { delete state.sponsor_games[id]; },
    
    // Farm Adventure
    async getFarmRegions() {
      return Object.values(state.farm_regions).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    },
    async getFarmLevels(regionId) {
      return Object.values(state.farm_levels)
        .filter(l => l.region_id === regionId)
        .sort((a, b) => (a.level_number || 0) - (b.level_number || 0));
    },
    async addFarmLevel(data) {
      const id = uuid();
      const item = { id, ...data };
      state.farm_levels[id] = item;
      return item;
    },

    // Delice QR System
    async createQRBatch(data) {
      // If data already has an id (e.g. generated by UUID in router), use it, otherwise generate one
      const id = data.id || uuid();
      const item = { ...data, id };
      state.delice_qr_batches[id] = item;
      return item;
    },
    async getQRBatches() { return Object.values(state.delice_qr_batches); },
    async getQRBatch(id) { return state.delice_qr_batches[id]; },
    async recordQRScan(data) {
      const id = state.delice_qr_scans.length + 1;
      const item = { id, ...data };
      state.delice_qr_scans.push(item);
      return item;
    },
    async getUserScans(userId, batchId) {
      return state.delice_qr_scans.filter(s => s.user_id === userId && (!batchId || s.batch_id === batchId));
    },
    async isTokenUsedByUser(userId, tokenUniqueId) {
      return state.delice_qr_scans.some(s => s.user_id === userId && s.token_unique_id === tokenUniqueId);
    },
    async unlockDeliceLevel(userId, category, levelId, unlockedUntil) {
        const key = `${userId}_${category}_${levelId}`;
        state.delice_user_unlocks[key] = { 
            user_id: userId, 
            category, 
            level_id: levelId,
            unlocked_until: unlockedUntil, 
            created_at: Date.now() 
        };
        return state.delice_user_unlocks[key];
    },
    async getUserUnlocks(userId) {
        return Object.values(state.delice_user_unlocks).filter(u => u.user_id === userId);
    },
    async getAllScans() { return state.delice_qr_scans; }, // For analytics
    async updateFarmLevel(id, data) {
      if (!state.farm_levels[id]) { return null; }
      state.farm_levels[id] = { ...state.farm_levels[id], ...data };
      return state.farm_levels[id];
    },
    async deleteFarmLevel(id) { delete state.farm_levels[id]; },
    async unlockRegion(id) {
      if (state.farm_regions[id]) {
        state.farm_regions[id].is_locked = false;
        return state.farm_regions[id];
      }
      return null;
    },

    // Challenge Questions
    async getChallengeQuestions(themeId) {
      return Object.values(state.challenge_questions).filter(q => q.theme_id === themeId);
    },
    async addChallengeQuestion(data) {
      const id = uuid();
      state.challenge_questions[id] = {id, ...data, created_at: Date.now()};
      return state.challenge_questions[id];
    },
    async updateChallengeQuestion(id, data) {
      if (!state.challenge_questions[id]) return null;
      Object.assign(state.challenge_questions[id], data);
      return state.challenge_questions[id];
    },
    async deleteChallengeQuestion(id) { delete state.challenge_questions[id]; },

    // Theme Counts
    async getChallengeThemesWithCounts() {
      const themes = Object.values(state.themes);
      const questions = Object.values(state.challenge_questions);
      
      return themes.map(t => {
          const count = questions.filter(q => q.theme_id === t.id).length;
          return { ...t, questionCount: count };
      });
    },

    // Admin Settings
    async getAdminSettings() { return state.admin_settings; },
    async setAdminSetting(key, value) { state.admin_settings[key] = {key, value}; return {key, value}; },

    // Titles & Badges
    async getTitles() { return Object.values(state.titles); },
    async addTitle(data) { const id = uuid(); state.titles[id] = {id, ...data}; return state.titles[id]; },
    async updateTitle(id, data) { if(!state.titles[id]) return null; Object.assign(state.titles[id], data); return state.titles[id]; },
    async deleteTitle(id) { delete state.titles[id]; },
    
    async getUserTitles(userId) {
        return Object.values(state.user_titles).filter(ut => ut.user_id === userId);
    },
    async addUserTitle(userId, titleId) {
        const key = `${userId}_${titleId}`;
        if (state.user_titles[key]) return state.user_titles[key]; // Already exists
        
        state.user_titles[key] = {
            user_id: userId,
            title_id: titleId,
            earned_at: Date.now(),
            is_active: false
        };
        return state.user_titles[key];
    },
    async setUserActiveTitle(userId, titleId) {
        // Deactivate all
        Object.values(state.user_titles).forEach(ut => {
            if (ut.user_id === userId) ut.is_active = false;
        });
        
        // Activate specific if provided (null to clear)
        if (titleId) {
            const key = `${userId}_${titleId}`;
            if (state.user_titles[key]) {
                state.user_titles[key].is_active = true;
            }
        }
        return this.getUserTitles(userId);
    },
  };
}

function createPgAdapter(pool) {
  return {
    async findUserByEmail(email) {
      const {rows} = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);
      return rows[0] || null;
    },
    async findUserByReferralCode(code) {
      const {rows} = await pool.query(`SELECT * FROM users WHERE referral_code=$1`, [code]);
      return rows[0] || null;
    },
    async getAllUsers() {
      const {rows} = await pool.query(`SELECT * FROM users ORDER BY id ASC`);
      return rows;
    },
    async createUser({email, password, username, referralCode, referredBy}) {
      const id = uuid();
      const password_hash = bcrypt.hashSync(password, 10);
      const {rows} = await pool.query(
        `INSERT INTO users(id, email, password_hash, username, referral_code, referred_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
        [id, email, password_hash, username, referralCode || null, referredBy || null]
      );
      return rows[0];
    },
    async getUserById(id) {
      const {rows} = await pool.query(`SELECT * FROM users WHERE id=$1`, [id]);
      return rows[0] || null;
    },
    async updateUser(id, data) {
      const keys = Object.keys(data);
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...keys.map(k => data[k])];
      const {rows} = await pool.query(`UPDATE users SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async addCoins(id, amount) {
      const {rows} = await pool.query(`UPDATE users SET coins = COALESCE(coins, 0) + $2 WHERE id=$1 RETURNING *`, [id, amount]);
      return rows[0];
    },

    async getThemes() {
      const {rows} = await pool.query(`SELECT * FROM themes ORDER BY sort_order ASC`);
      return rows;
    },
    async addTheme(data) {
      const id = uuid();
      const {rows} = await pool.query(
        `INSERT INTO themes(id, language, name, image_key, image_url, sort_order, is_premium) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [id, data.language, data.name, data.image_key, data.image_url, data.sort_order || 0, !!data.is_premium]
      );
      return rows[0];
    },
    async updateTheme(id, data) {
      const keys = Object.keys(data);
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...keys.map(k => data[k])];
      const {rows} = await pool.query(`UPDATE themes SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async deleteTheme(id) {await pool.query(`DELETE FROM themes WHERE id=$1`, [id]);},

    async getLevels(themeId) {
      const {rows} = await pool.query(
        themeId ? `SELECT * FROM levels WHERE theme_id=$1 ORDER BY level_number ASC` : `SELECT * FROM levels ORDER BY theme_id, level_number ASC`,
        themeId ? [themeId] : []
      );
      return rows;
    },
    async addLevel(data) {
      const id = uuid();
      const {rows} = await pool.query(
        `INSERT INTO levels(id, theme_id, level_number, image_key, image_url, correct_answer, letters, reward_coins, difficulty, language, is_active)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [id, data.theme_id, data.level_number, data.image_key, data.image_url, data.correct_answer, data.letters, data.reward_coins || 10, data.difficulty || 'easy', data.language || 'ar', data.is_active ?? true]
      );
      return rows[0];
    },
    async updateLevel(id, data) {
      const keys = Object.keys(data);
      // Ensure we don't set undefined values
      const safeValues = keys.map(k => {
          const val = data[k];
          // Convert empty string for images to null to avoid constraint issues if any
          if ((k === 'image_key' || k === 'image_url') && val === '') return null;
          return val;
      });
      
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...safeValues];
      const {rows} = await pool.query(`UPDATE levels SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async deleteLevel(id) {await pool.query(`DELETE FROM levels WHERE id=$1`, [id]);},

    // Sponsor Games
    async getSponsorGames() {
      const {rows} = await pool.query(`SELECT * FROM sponsor_games ORDER BY created_at DESC`);
      return rows;
    },
    async addSponsorGame(data) {
      const id = uuid();
      const {rows} = await pool.query(
        `INSERT INTO sponsor_games(id, name, type, is_active, created_at, config) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
        [id, data.name, data.type, !!data.is_active, Date.now(), data.config || {}]
      );
      return rows[0];
    },
    async updateSponsorGame(id, data) {
      const keys = Object.keys(data);
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...keys.map(k => data[k])];
      const {rows} = await pool.query(`UPDATE sponsor_games SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async deleteSponsorGame(id) { await pool.query(`DELETE FROM sponsor_games WHERE id=$1`, [id]); },

    // Farm Adventure
    async getFarmRegions() {
      const {rows} = await pool.query(`SELECT * FROM farm_regions ORDER BY sort_order ASC`);
      return rows;
    },
    async getFarmLevels(regionId) {
      const {rows} = await pool.query(`SELECT * FROM farm_levels WHERE region_id=$1 ORDER BY level_number ASC`, [regionId]);
      return rows;
    },
    async addFarmLevel(data) {
      const id = uuid();
      const {rows} = await pool.query(
        `INSERT INTO farm_levels(id, region_id, level_number, type, config, reward_coins, reward_stars) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [id, data.region_id, data.level_number, data.type, data.config || {}, data.reward_coins || 10, data.reward_stars || 1]
      );
      return rows[0];
    },
    async updateFarmLevel(id, data) {
      const keys = Object.keys(data);
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...keys.map(k => data[k])];
      const {rows} = await pool.query(`UPDATE farm_levels SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async deleteFarmLevel(id) { await pool.query(`DELETE FROM farm_levels WHERE id=$1`, [id]); },
    async unlockRegion(id) {
        await pool.query(`UPDATE farm_regions SET is_locked=FALSE WHERE id=$1`, [id]);
        const {rows} = await pool.query(`SELECT * FROM farm_regions WHERE id=$1`, [id]);
        return rows[0];
    },

    // Challenge Questions
    async getChallengeQuestions(themeId) {
      const {rows} = await pool.query(`SELECT * FROM challenge_questions WHERE theme_id=$1 ORDER BY created_at DESC`, [themeId]);
      return rows;
    },
    async addChallengeQuestion(data) {
      const id = uuid();
      const {rows} = await pool.query(
        `INSERT INTO challenge_questions(id, theme_id, type, data, time_limit, created_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
        [id, data.theme_id, data.type, data.data, data.time_limit || 30, Date.now()]
      );
      return rows[0];
    },
    async updateChallengeQuestion(id, data) {
      const keys = Object.keys(data);
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...keys.map(k => data[k])];
      const {rows} = await pool.query(`UPDATE challenge_questions SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async deleteChallengeQuestion(id) { await pool.query(`DELETE FROM challenge_questions WHERE id=$1`, [id]); },

    // Theme Counts
    async getChallengeThemesWithCounts() {
        const {rows} = await pool.query(`
            SELECT t.*, COUNT(q.id)::int as "questionCount"
            FROM themes t
            LEFT JOIN challenge_questions q ON q.theme_id = t.id
            GROUP BY t.id
            ORDER BY t.sort_order ASC
        `);
        return rows;
    },

    // Titles & Badges
    async getTitles() {
      const {rows} = await pool.query(`SELECT * FROM titles ORDER BY category, name_ar`);
      return rows;
    },
    async addTitle(data) {
      const id = uuid();
      const {rows} = await pool.query(
        `INSERT INTO titles(id, name_ar, name_fr, category, icon, color, conditions, is_active) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [id, data.name_ar, data.name_fr, data.category, data.icon, data.color, data.conditions || {}, !!data.is_active]
      );
      return rows[0];
    },
    async updateTitle(id, data) {
      const keys = Object.keys(data);
      const set = keys.map((k, i) => `${k}=$${i+2}`).join(',');
      const values = [id, ...keys.map(k => data[k])];
      const {rows} = await pool.query(`UPDATE titles SET ${set} WHERE id=$1 RETURNING *`, values);
      return rows[0];
    },
    async deleteTitle(id) { await pool.query(`DELETE FROM titles WHERE id=$1`, [id]); },

    async getUserTitles(userId) {
      const {rows} = await pool.query(`
        SELECT ut.*, t.name_ar, t.name_fr, t.icon, t.color, t.category 
        FROM user_titles ut 
        JOIN titles t ON ut.title_id = t.id 
        WHERE ut.user_id=$1
      `, [userId]);
      return rows;
    },
    async addUserTitle(userId, titleId) {
      // Check exist
      const check = await pool.query(`SELECT * FROM user_titles WHERE user_id=$1 AND title_id=$2`, [userId, titleId]);
      if (check.rows.length > 0) return check.rows[0];

      const {rows} = await pool.query(
        `INSERT INTO user_titles(user_id, title_id, earned_at, is_active) VALUES($1,$2,$3,FALSE) RETURNING *`,
        [userId, titleId, Date.now()]
      );
      return rows[0];
    },
    async unlockDeliceLevel(userId, category, levelId, unlockedUntil) {
      const {rows} = await pool.query(
        `INSERT INTO delice_level_unlocks(user_id, category, level_id, unlocked_until, created_at)
         VALUES($1, $2, $3, $4, $5)
         ON CONFLICT (user_id, category, level_id)
         DO UPDATE SET unlocked_until = $4, created_at = $5
         RETURNING *`,
        [userId, category, levelId, unlockedUntil, Date.now()]
      );
      return rows[0];
    },
    async getUserUnlocks(userId) {
        const {rows} = await pool.query(`SELECT * FROM delice_level_unlocks WHERE user_id=$1`, [userId]);
        return rows;
    },
    async setUserActiveTitle(userId, titleId) {
        await pool.query(`UPDATE user_titles SET is_active=FALSE WHERE user_id=$1`, [userId]);
        if (titleId) {
            await pool.query(`UPDATE user_titles SET is_active=TRUE WHERE user_id=$1 AND title_id=$2`, [userId, titleId]);
        }
        return this.getUserTitles(userId);
    },
  };
}
