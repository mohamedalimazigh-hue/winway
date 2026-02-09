import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { sendWelcomeEmail } from '../utils/mailer.js';

export function authRouter(app) {
  const router = express.Router();
  const db = app.get('db');
  const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret'; // For dev only

  router.post('/signup', async (req, res) => {
    const {email, password, username, referralCode} = req.body || {};
    if (!email || !password) return res.status(400).json({error: 'email and password required'});
    const existing = await db.findUserByEmail(email);
    if (existing) return res.status(400).json({error: 'email already exists'});
    
    // Check referral
    let referrer = null;
    if (referralCode) {
        referrer = await db.findUserByReferralCode(referralCode);
    }

    // Generate own referral code
    const ownReferralCode = (username || email.split('@')[0]).slice(0, 4).toUpperCase() + Math.floor(1000 + Math.random() * 9000);

    const user = await db.createUser({
        email, 
        password, 
        username: username || email.split('@')[0],
        referralCode: ownReferralCode,
        referredBy: referrer ? referrer.id : null
    });
    
    // Apply Referral Rewards
    if (referrer) {
        // Reward Referrer (100 coins)
        await db.addCoins(referrer.id, 100);
        // Reward New User (50 coins)
        await db.addCoins(user.id, 50);
        user.coins = 50; // Update local object for response
    }

    // Send Welcome Email
    try {
        await sendWelcomeEmail(email, user.username);
    } catch (e) {
        console.error('Failed to send welcome email:', e);
    }

    const token = jwt.sign({uid: user.id, role: user.role}, JWT_SECRET, {expiresIn: '7d'});
    res.json({token, uid: user.id, role: user.role, username: user.username, coins: user.coins, referralCode: user.referralCode});
  });

  router.post('/login', async (req, res) => {
    const {email, password} = req.body || {};
    const user = await db.findUserByEmail(email);
    if (!user) return res.status(400).json({error: 'invalid credentials'});
    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(400).json({error: 'invalid credentials'});
    const token = jwt.sign({uid: user.id, role: user.role}, JWT_SECRET, {expiresIn: '7d'});
    res.json({
        token, 
        uid: user.id, 
        role: user.role, 
        username: user.username,
        coins: user.coins,
        referralCode: user.referral_code || user.referralCode
    });
  });

  router.post('/social-login', async (req, res) => {
    const {email, username, provider} = req.body || {};
    if (!email) return res.status(400).json({error: 'email required'});

    let user = await db.findUserByEmail(email);
    if (!user) {
        // Create new user for social login
        // Use a random password since they login via social
        const randomPassword = Math.random().toString(36);
        // Generate own referral code
        const ownReferralCode = (username || email.split('@')[0]).slice(0, 4).toUpperCase() + Math.floor(1000 + Math.random() * 9000);
        
        user = await db.createUser({
            email, 
            password: randomPassword, 
            username: username || email.split('@')[0],
            referralCode: ownReferralCode
        });
        
        // Send welcome email for new social users too?
        try {
             await sendWelcomeEmail(email, user.username);
        } catch(e) {}
    }

    const token = jwt.sign({uid: user.id, role: user.role}, JWT_SECRET, {expiresIn: '7d'});
    res.json({
        token, 
        uid: user.id, 
        role: user.role, 
        username: user.username,
        coins: user.coins,
        referralCode: user.referral_code || user.referralCode
    });
  });

  router.post('/reset-password', async (req, res) => {
    const {email} = req.body;
    const user = await db.findUserByEmail(email);
    if (!user) return res.status(404).json({error: 'not found'});
    
    // Generate new password
    const newPass = Math.random().toString(36).slice(-8);
    const hash = bcrypt.hashSync(newPass, 10);
    await db.updateUser(user.id, {password_hash: hash});
    
    console.log(`[Mock Email] Password reset for ${email}: ${newPass}`);
    res.json({success: true, message: 'Password reset email sent (check console)'});
  });

  router.post('/send-email-verification', async (req, res) => {
    const { uid } = req.body;
    const user = await db.getUserById(uid);
    if (!user) return res.status(404).json({error: 'user not found'});

    if (user.email_verified) {
        return res.status(400).json({error: 'already_verified', message: 'Email already verified'});
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await db.updateUser(uid, {
        email_verification_token: otp,
        email_token_expires_at: expiresAt
    });

    console.log(`[Mock Email] Verification OTP for ${user.email}: ${otp}`);
    
    // In production, use sendEmail(user.email, otp)
    
    res.json({success: true, message: 'Verification email sent'});
  });

  router.post('/verify-email', async (req, res) => {
    const { uid, otp } = req.body;
    const user = await db.getUserById(uid);
    if (!user) return res.status(404).json({error: 'user not found'});

    if (user.email_verified) {
        return res.json({success: true, message: 'Already verified'});
    }

    if (user.email_verification_token !== otp) {
        return res.status(400).json({error: 'invalid_otp', message: 'Invalid verification code'});
    }

    if (Date.now() > (user.email_token_expires_at || 0)) {
        return res.status(400).json({error: 'expired_otp', message: 'Verification code expired'});
    }

    await db.updateUser(uid, {
        email_verified: true,
        email_verified_at: Date.now(),
        email_verification_token: null,
        email_token_expires_at: null
    });

    res.json({success: true, message: 'Email verified successfully'});
  });

  router.get('/me', async (req, res) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({error: 'missing token'});
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await db.getUserById(decoded.uid);
      
      // Lazy generate referral code if missing
      let code = user.referral_code || user.referralCode;
      if (!code) {
          code = (user.username || user.email?.split('@')[0] || 'USER').slice(0, 4).toUpperCase() + Math.floor(1000 + Math.random() * 9000);
          // Save to DB (using snake_case for compatibility with PG, Memory adapter will just store the key)
          await db.updateUser(user.id, { referral_code: code, referralCode: code });
      }

      res.json({
          uid: user.id, 
          username: user.username, 
          coins: user.coins, 
          totalScore: user.total_score, 
          role: user.role,
          referralCode: code
      });
    } catch (e) {
      console.error(e);
      res.status(401).json({error: 'invalid token'});
    }
  });

  return router;
}
