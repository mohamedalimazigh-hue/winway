
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:4000';

async function run() {
    try {
        console.log('--- 1. Generate Batch ---');
        const batchRes = await fetch(`${BASE_URL}/delice-qr/admin/generate-batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Test Batch',
                product_type: 'cheese',
                count: 1,
                valid_days: 30
            })
        });
        const batchData = await batchRes.json();
        console.log('Batch Result:', batchData);

        if (!batchData.tokens || batchData.tokens.length === 0) {
            throw new Error('No tokens generated');
        }

        const token = batchData.tokens[0];
        console.log('Token:', token);

        console.log('\n--- 2. Scan Token (User u_mock1) ---');
        const scanRes = await fetch(`${BASE_URL}/delice-qr/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                token: token,
                user_id: 'u_mock1'
            })
        });
        const scanData = await scanRes.json();
        console.log('Scan Result:', scanData);

        console.log('\n--- 3. Check Unlocks (User u_mock1) ---');
        const unlockRes = await fetch(`${BASE_URL}/delice-qr/unlocks/u_mock1`);
        const unlockData = await unlockRes.json();
        console.log('Unlocks:', unlockData);

        // Verify cheese is unlocked
        const hasCheese = unlockData.some(u => u.category === 'cheese');
        if (hasCheese) {
            console.log('\nSUCCESS: Cheese category is unlocked!');
        } else {
            console.error('\nFAILURE: Cheese category NOT unlocked.');
        }

    } catch (e) {
        console.error('Error:', e);
    }
}

run();
