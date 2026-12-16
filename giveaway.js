const https = require('https');

const TOKEN = process.env.KICKLET_TOKEN;
const USER_ID = process.env.USER_ID;

function apiRequest(method, path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'kicklet.app',
      path: path,
      method: method,
      headers: {
        'Authorization': `APIToken ${TOKEN}`,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`${method} ${path} → ${res.statusCode}`);
        console.log('Body:', data || '(empty)');
        resolve({ status: res.statusCode, raw: data });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function main() {
  // Použij ID z posledního giveawaye, který měl entries
  const id = '17125';

  const paths = [
    `/api/${USER_ID}/giveaway/${id}/entries`,
    `/api/${USER_ID}/giveaway/${id}/participants`,
    `/api/${USER_ID}/giveaways/${id}/entries`,
    `/api/${USER_ID}/giveaway/${id}/entry`,
    `/api/giveaway/${id}/entries`,
  ];

  for (const p of paths) {
    console.log('\n---');
    await apiRequest('GET', p);
  }
}

main().catch(console.error);
