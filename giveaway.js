const https = require('https');

const TOKEN = process.env.KICKLET_TOKEN;
const USER_ID = process.env.USER_ID;
const POINTS_REWARD = 100;

const WORDS = ["pávnička", "Tonny", "Boruačka", "join", "degrad", "rankup", "stx", "vigero", "10-50"];

function apiRequest(method, path, body = null) {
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
        console.log(`API ${method} ${path} → ${res.statusCode}`);
        console.log('Response body:', data);
        try {
          resolve({ status: res.statusCode, data: data ? JSON.parse(data) : null, raw: data });
        } catch (e) {
          resolve({ status: res.statusCode, data: null, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function sendChatMessage(content) {
  return apiRequest('POST', '/api/kick/message', { content });
}

async function createGiveaway(keyword) {
  // Zkusíme několik možných variant
  const attempts = [
    { path: `/api/${USER_ID}/giveaway`, body: { entryType: "keyword", keyword, costs: 0 } },
    { path: `/api/giveaway`, body: { entryType: "keyword", keyword, costs: 0 } },
    { path: `/api/${USER_ID}/giveaways`, body: { entryType: "keyword", keyword, costs: 0 } },
  ];

  for (const attempt of attempts) {
    console.log('Trying:', attempt.path);
    const result = await apiRequest('POST', attempt.path, attempt.body);
    if (result.status >= 200 && result.status < 300) {
      return result;
    }
  }
  return { status: 400, data: null };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  if (!TOKEN || !USER_ID) {
    console.error('Missing KICKLET_TOKEN or USER_ID');
    process.exit(1);
  }

  console.log('USER_ID:', USER_ID);

  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  console.log('Selected word:', word);

  // Nejdřív zkusíme jen poslat zprávu, ať ověříme token
  console.log('Sending test message...');
  const msg = await sendChatMessage('Test zprávy z GitHub Actions');
  console.log('Message result:', msg.status);

  // Pak giveaway
  const created = await createGiveaway(word);
  console.log('Final create result:', created);

  if (!created.data || created.status >= 400) {
    console.error('Failed to create giveaway');
    return;
  }

  console.log('Success! Giveaway created.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
