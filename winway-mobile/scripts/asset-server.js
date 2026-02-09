const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const IMAGES_DIR = path.join(__dirname, '../src/assets/images');
const REGISTRY_FILE = path.join(__dirname, '../src/services/imageRegistry.ts');

// Ensure images dir exists
if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

const server = http.createServer((req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.method === 'POST' && req.url === '/upload') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            try {
                const { name, type, base64 } = JSON.parse(body);
                
                if (!name || !base64) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing name or base64 data' }));
                    return;
                }

                saveImage(name, Buffer.from(base64, 'base64'), res);

            } catch (e) {
                console.error(e);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: e.message }));
            }
        });
    } else if (req.method === 'POST' && req.url === '/upload-url') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            try {
                const { url, name } = JSON.parse(body);
                
                if (!url) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing url' }));
                    return;
                }

                console.log(`Downloading from URL: ${url}`);
                const protocol = url.startsWith('https') ? require('https') : require('http');
                
                protocol.get(url, (response) => {
                    if (response.statusCode !== 200) {
                        res.writeHead(400, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: `Failed to download: ${response.statusCode}` }));
                        return;
                    }

                    const chunks = [];
                    response.on('data', (chunk) => chunks.push(chunk));
                    response.on('end', () => {
                        const buffer = Buffer.concat(chunks);
                        // Infer name if not provided
                        let fileName = name;
                        if (!fileName) {
                            const urlPath = url.split('?')[0];
                            fileName = path.basename(urlPath) || `download_${Date.now()}.png`;
                            if (!fileName.includes('.')) fileName += '.png';
                        }
                        
                        saveImage(fileName, buffer, res);
                    });
                }).on('error', (err) => {
                    console.error('Download error:', err);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: err.message }));
                });

            } catch (e) {
                console.error(e);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: e.message }));
            }
        });
    } else {
        res.writeHead(404);
        res.end();
    }
});

function saveImage(name, buffer, res) {
    try {
        // Clean file name
        const safeName = name.replace(/[^a-zA-Z0-9.-]/g, '_').toLowerCase();
        const filePath = path.join(IMAGES_DIR, safeName);
        
        // Write file
        fs.writeFileSync(filePath, buffer);
        console.log(`Saved image to: ${filePath}`);

        // Update Registry
        updateRegistry(safeName);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
            success: true, 
            imageKey: path.parse(safeName).name,
            path: filePath 
        }));
    } catch (e) {
        console.error(e);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
    }
}

function updateRegistry(fileName) {
    let content = fs.readFileSync(REGISTRY_FILE, 'utf8');
    const key = path.parse(fileName).name;
    const requireLine = `  '${key}': require('../assets/images/${fileName}'),`;

    // Check if key already exists
    if (content.includes(`'${key}':`)) {
        console.log(`Registry already contains key: ${key}`);
        return;
    }

    // Insert into LOCAL_IMAGES object
    // Looking for "export const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {"
    const marker = 'export const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {';
    const index = content.indexOf(marker);
    
    if (index !== -1) {
        const insertPos = index + marker.length;
        const newContent = content.slice(0, insertPos) + '\n' + requireLine + content.slice(insertPos);
        fs.writeFileSync(REGISTRY_FILE, newContent);
        console.log(`Updated registry with key: ${key}`);
    } else {
        console.error('Could not find LOCAL_IMAGES marker in registry file');
    }
}

server.listen(PORT, () => {
    console.log(`Asset Server running at http://localhost:${PORT}`);
});
