
const SERVER_URL = 'http://localhost:4000';

const GAMES = [
    {
        name: 'Delice Danone Quiz',
        type: 'quiz',
        isActive: true,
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
    {
        name: 'Delice Memory Challenge',
        type: 'memory',
        isActive: true,
        config: {
            images: ['delice_danup', 'delice_mamzouj', 'delice_yoghurt', 'delice_cheese']
        }
    },
    {
        name: 'Ooredoo Mega Quiz',
        type: 'quiz',
        isActive: true,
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
    {
        name: 'Coca Cola Puzzle',
        type: 'puzzle',
        isActive: false,
        config: {}
    },
    {
        name: 'Tunisie Telecom Memory',
        type: 'memory',
        isActive: true,
        config: {
            images: ['tt_logo', 'tt_sim', 'tt_router', 'tt_shop']
        }
    }
];

async function seed() {
    try {
        const check = await fetch(`${SERVER_URL}/health`);
        if (!check.ok) {
            console.error('Server not running at ' + SERVER_URL);
            process.exit(1);
        }
        
        console.log('Server is up. Seeding games...');
        
        for (const game of GAMES) {
            const res = await fetch(`${SERVER_URL}/sponsors`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(game)
            });
            const data = await res.json();
            console.log(`Created: ${data.name} (${data.id})`);
        }
        
        console.log('Done!');
    } catch (e) {
        console.error('Error:', e.message);
    }
}

seed();
