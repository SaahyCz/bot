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
        console.log(`${method} ${path} → ${res.statusCode}`);
        try {
          resolve({ status: res.statusCode, data: data ? JSON.parse(data) : null });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function sendMessage(content) {
  return apiRequest('POST', '/api/kick/message', { content });
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  if (!TOKEN || !USER_ID) {
    console.error('Missing secrets');
    process.exit(1);
  }

  console.log('Waiting 2 minutes before starting...');
  await sleep(2 * 60 * 1000);

  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  console.log('Starting giveaway with word:', word);

  // Oznámení
  await sendMessage(`🎁 Nová soutěž o ${POINTS_REWARD} bodů!`);
  await sendMessage(`Napište přesně slovo **${word}** do chatu pro přihlášení. Máte 1 minutu.`);

  // Vytvoření giveaway
  const created = await apiRequest('POST', `/api/${USER_ID}/giveaway`, {
    entryType: "keyword",
    keyword: word
  });

  const id = created.data?.id;
  if (!id) {
    console.error('Failed to create giveaway', created);
    return;
  }
  console.log('Created giveaway ID:', id);

  // Čekání 1 minutu na přihlášení
  console.log('Waiting 1 minute for entries...');
  await sleep(60 * 1000);

  // Ukončení
  await apiRequest('PATCH', `/api/${USER_ID}/giveaway/${id}/stop`);
  console.log('Giveaway stopped');

  await sendMessage('Soutěž skončila.');

  console.log('Done');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
