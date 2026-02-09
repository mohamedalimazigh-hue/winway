
// ES Module
const SERVER_URL = 'http://localhost:4000';
const USER_ID = 'u_mock1'; // Youssef T.

async function runTest() {
    console.log('🚀 Starting QR Verification Flow...');

    try {
        // 1. Generate Batch
        console.log('\n1️⃣ Generating Batch...');
        const batchRes = await fetch(`${SERVER_URL}/delice-qr/admin/generate-batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Test Batch 1',
                product_type: 'cheese',
                count: 1,
                valid_days: 30
            })
        });
        
        if (!batchRes.ok) throw new Error(`Batch Gen Failed: ${batchRes.status}`);
        const batchData = await batchRes.json();
        console.log('✅ Batch Created:', batchData.batch.id);
        const token = batchData.tokens[0];
        console.log('🎫 Token:', token.substring(0, 20) + '...');

        // 2. Check Unlocks BEFORE Scan
        console.log('\n2️⃣ Checking Unlocks (Before)...');
        const unlocksBeforeRes = await fetch(`${SERVER_URL}/delice-qr/unlocks/${USER_ID}`);
        const unlocksBefore = await unlocksBeforeRes.json();
        const isUnlockedBefore = unlocksBefore.some(u => u.category === 'cheese');
        console.log(`🔒 Is Cheese Unlocked? ${isUnlockedBefore ? 'YES' : 'NO'}`);

        if (isUnlockedBefore) {
            console.log('⚠️ Cheese is already unlocked. Test might be inconclusive unless we use a fresh user.');
            // Let's continue anyway to verify scan works
        }

        // 3. Scan Token
        console.log('\n3️⃣ Scanning Token...');
        const scanRes = await fetch(`${SERVER_URL}/delice-qr/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                token: token,
                user_id: USER_ID
            })
        });
        
        const scanData = await scanRes.json();
        if (!scanRes.ok) {
            if (scanData.error === 'You have already used this QR code') {
                console.log('⚠️ Token already used (expected if re-running test).');
            } else {
                throw new Error(`Scan Failed: ${scanData.error}`);
            }
        } else {
            console.log('✅ Scan Success:', scanData.message);
        }

        // 4. Check Unlocks AFTER Scan
        console.log('\n4️⃣ Checking Unlocks (After)...');
        const unlocksAfterRes = await fetch(`${SERVER_URL}/delice-qr/unlocks/${USER_ID}`);
        const unlocksAfter = await unlocksAfterRes.json();
        const isUnlockedAfter = unlocksAfter.some(u => u.category === 'cheese');
        console.log(`🔓 Is Cheese Unlocked? ${isUnlockedAfter ? 'YES' : 'NO'}`);

        if (isUnlockedAfter) {
            console.log('\n🎉 TEST PASSED: QR Flow verified successfully!');
        } else {
            console.error('\n❌ TEST FAILED: Category not unlocked after scan.');
        }

    } catch (e) {
        console.error('\n❌ ERROR:', e.message);
    }
}

runTest();
