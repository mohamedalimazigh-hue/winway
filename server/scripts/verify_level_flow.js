
// ES Module
const SERVER_URL = 'http://localhost:4000';
const USER_ID = 'u_mock1'; // Youssef T.
const LEVEL_ID = 2; // Testing unlock for Level 2

async function runLevelTest() {
    console.log('🚀 Starting Level QR Verification Flow...');

    try {
        // 1. Generate Batch
        console.log('\n1️⃣ Generating Batch...');
        const batchRes = await fetch(`${SERVER_URL}/delice-qr/admin/generate-batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Test Batch Levels',
                product_type: 'cheese',
                count: 1,
                valid_days: 30
            })
        });
        
        if (!batchRes.ok) throw new Error(`Batch Gen Failed: ${batchRes.status}`);
        const batchData = await batchRes.json();
        const token = batchData.tokens[0];
        console.log('🎫 Token:', token.substring(0, 20) + '...');

        // 2. Check Unlocks BEFORE Scan
        console.log('\n2️⃣ Checking Unlocks (Before)...');
        const unlocksBeforeRes = await fetch(`${SERVER_URL}/delice-qr/unlocks/${USER_ID}`);
        const unlocksBefore = await unlocksBeforeRes.json();
        const isUnlockedBefore = unlocksBefore.some(u => parseInt(u.level_id) === LEVEL_ID && u.category === 'cheese');
        console.log(`🔒 Is Level ${LEVEL_ID} Unlocked? ${isUnlockedBefore ? 'YES' : 'NO'}`);

        // 3. Scan Token for Specific Level
        console.log(`\n3️⃣ Scanning Token for Level ${LEVEL_ID}...`);
        const scanRes = await fetch(`${SERVER_URL}/delice-qr/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                token: token,
                user_id: USER_ID,
                level_id: LEVEL_ID
            })
        });
        
        const scanData = await scanRes.json();
        if (!scanRes.ok) {
             throw new Error(`Scan Failed: ${scanData.error}`);
        } else {
            console.log('✅ Scan Success:', scanData.message);
        }

        // 4. Check Unlocks AFTER Scan
        console.log('\n4️⃣ Checking Unlocks (After)...');
        const unlocksAfterRes = await fetch(`${SERVER_URL}/delice-qr/unlocks/${USER_ID}`);
        const unlocksAfter = await unlocksAfterRes.json();
        const isUnlockedAfter = unlocksAfter.some(u => parseInt(u.level_id) === LEVEL_ID && u.category === 'cheese');
        console.log(`🔓 Is Level ${LEVEL_ID} Unlocked? ${isUnlockedAfter ? 'YES' : 'NO'}`);

        if (isUnlockedAfter) {
            console.log('\n🎉 TEST PASSED: Level QR Flow verified successfully!');
        } else {
            console.error('\n❌ TEST FAILED: Level not unlocked after scan.');
        }

    } catch (e) {
        console.error('\n❌ ERROR:', e.message);
    }
}

runLevelTest();
