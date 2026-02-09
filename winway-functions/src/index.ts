import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'
import dayjs from 'dayjs'

admin.initializeApp()
const db = admin.firestore()

async function ensureRate(uid: string, key: string, windowMs: number) {
  const now = Date.now()
  const docId = `${uid}_${key}`
  const ref = db.collection('ratelimits').doc(docId)
  const snap = await ref.get()
  const last = snap.exists ? snap.data()!.ts as number : 0
  if (last && now - last < windowMs) throw new functions.https.HttpsError('resource-exhausted', 'rate')
  await ref.set({ts: now}, {merge: true})
}

export const grantDailyReward = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'auth')
  const uid = context.auth.uid
  await ensureRate(uid, 'daily', 2000)
  const today = dayjs().format('YYYY-MM-DD')
  const claimRef = db.collection('daily_claims').doc(uid)
  const claim = await claimRef.get()
  const last = claim.exists ? claim.data()!.last : null
  if (last === today) return {coins: 0, last: last, streak: claim.exists ? claim.data()!.streak || 1 : 1}
  let streak = claim.exists && last && dayjs(last).add(1, 'day').isSame(dayjs(), 'day') ? (claim.data()!.streak || 1) + 1 : 1
  let reward = 10 + streak * 2
  await db.collection('users').doc(uid).update({coins: admin.firestore.FieldValue.increment(reward)})
  await claimRef.set({last: today, streak}, {merge: true})
  await db.collection('rewards_logs').doc(`${uid}_${today}`).set({uid, type: 'daily', amount: reward, at: admin.firestore.FieldValue.serverTimestamp()})
  return {coins: reward, last: today, streak}
})

export const grantAdReward = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'auth')
  const uid = context.auth.uid
  await ensureRate(uid, 'ad', 3000)
  await db.collection('users').doc(uid).update({coins: admin.firestore.FieldValue.increment(5)})
  await db.collection('rewards_logs').add({uid, type: 'ad', amount: 5, at: admin.firestore.FieldValue.serverTimestamp()})
  return {amount: 5}
})

export const redeemReferral = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'auth')
  const uid = context.auth.uid
  const code = String(data.code || '')
  const ref = await db.collection('referrals').doc(code).get()
  if (!ref.exists) throw new functions.https.HttpsError('failed-precondition', 'invalid')
  const inviter = ref.data()!.uid as string
  const existing = await db.collection('referrals_rewards').doc(`${inviter}_${uid}`).get()
  if (existing.exists) throw new functions.https.HttpsError('already-exists', 'redeemed')
  await db.collection('referrals_rewards').doc(`${inviter}_${uid}`).set({inviter, invitee: uid, at: admin.firestore.FieldValue.serverTimestamp()})
  await db.collection('users').doc(inviter).update({coins: admin.firestore.FieldValue.increment(20)})
  await db.collection('users').doc(uid).update({coins: admin.firestore.FieldValue.increment(20)})
  return {ok: true}
})

export const generateReferral = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'auth')
  const uid = context.auth.uid
  const existing = await db.collection('users').doc(uid).get()
  const curCode = existing.exists ? existing.data()!.referralCode : null
  if (curCode) return {code: curCode}
  const code = Math.random().toString(36).substring(2, 10)
  await db.collection('referrals').doc(code).set({uid, createdAt: admin.firestore.FieldValue.serverTimestamp()})
  await db.collection('users').doc(uid).update({referralCode: code})
  return {code}
})

export const bindDevice = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'auth')
  const uid = context.auth.uid
  const deviceId = String(data.deviceId || '')
  if (!deviceId) throw new functions.https.HttpsError('invalid-argument', 'device')
  await db.collection('devices').doc(deviceId).set({uid, boundAt: admin.firestore.FieldValue.serverTimestamp()}, {merge: true})
  await db.collection('users').doc(uid).update({deviceId})
  return {ok: true}
})

export const grantGameReward = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'auth')
  const uid = context.auth.uid
  const gameId = String(data.gameId || '')
  const level = Number(data.level || 1)
  const score = Number(data.score || 0)
  if (!gameId || level <= 0) throw new functions.https.HttpsError('invalid-argument', 'args')
  await ensureRate(uid, `game_${gameId}`, 1500)
  if (score < 0 || score > 10000) throw new functions.https.HttpsError('failed-precondition', 'score')
  const cfgRef = db.collection('rewards_config').doc(gameId)
  const cfgSnap = await cfgRef.get()
  const base = cfgSnap.exists ? cfgSnap.data()!.base || 5 : 5
  const factor = cfgSnap.exists ? cfgSnap.data()!.factor || 0.01 : 0.01
  const coins = Math.floor(base + score * factor + level)
  await db.collection('users').doc(uid).update({coins: admin.firestore.FieldValue.increment(coins)})
  await db.collection('rewards_logs').add({uid, type: 'game', gameId, level, score, amount: coins, at: admin.firestore.FieldValue.serverTimestamp()})
  return {coins}
})
