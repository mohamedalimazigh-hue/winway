
const SERVER_URL = 'http://localhost:4000';

const LEVELS = [
    // --- Region 1: Boissons Gazéifiées (r1) ---
    {
        region_id: 'r1',
        level_number: 1,
        type: 'memory',
        config: {
            images: ['delice_danup', 'delice_yoghurt', 'delice_cheese'], // Will be mapped to real images
            pairs: 3
        },
        reward_coins: 10
    },
    {
        region_id: 'r1',
        level_number: 2,
        type: 'quiz',
        config: {
            question: 'ما هو المشروب الغازي الأكثر شعبية من ديليس؟',
            options: ['Voga', 'Boga', 'Coca', 'Fanta'],
            answer: 'Boga'
        },
        reward_coins: 15
    },
    {
        region_id: 'r1',
        level_number: 3,
        type: 'puzzle',
        config: {
            image: 'boga_bottle'
        },
        reward_coins: 20
    },

    // --- Region 3: Lait (r3) ---
    {
        region_id: 'r3',
        level_number: 1,
        type: 'quiz',
        config: {
            question: 'ما هو لون علبة حليب ديليس كامل الدسم؟',
            options: ['أزرق', 'أحمر', 'أخضر', 'أصفر'],
            answer: 'أحمر'
        },
        reward_coins: 10
    },
    {
        region_id: 'r3',
        level_number: 2,
        type: 'word_image',
        config: {
            image: 'cow',
            word: 'بقرة'
        },
        reward_coins: 15
    }
];

async function seed() {
    try {
        const check = await fetch(`${SERVER_URL}/health`);
        if (!check.ok) {
            console.error('Server not running at ' + SERVER_URL);
            process.exit(1);
        }
        
        console.log('Server is up. Seeding farm levels...');
        
        for (const level of LEVELS) {
            const res = await fetch(`${SERVER_URL}/farm/levels`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(level)
            });
            const data = await res.json();
            console.log(`Created Level ${data.level_number} for ${data.region_id} (${data.id})`);
        }
        
        console.log('Done!');
    } catch (e) {
        console.error('Error:', e.message);
    }
}

seed();
