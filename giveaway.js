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

  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  console.log('Word:', word);

  await sendMessage(`🎁 Nová soutěž o ${POINTS_REWARD} bodů!`);
  await sendMessage(`Napište přesně slovo **${word}** do chatu pro přihlášení. Máte 1 minutu.`);

  const created = await apiRequest('POST', `/api/${USER_ID}/giveaway`, {
    entryType: "keyword",
    keyword: word
  });

  const id = created.data?.id;
  if (!id) {
    console.error('Failed to create', created);
    return;
  }
  console.log('Created ID:', id);

  console.log('Waiting 60s...');
  await sleep(60 * 1000);

  // Zkusíme získat entries před ukončením
  const before = await apiRequest('GET', `/api/${USER_ID}/giveaway/${id}`);
  console.log('Before stop:', JSON.stringify(before.data, null, 2));

  await apiRequest('PATCH', `/api/${USER_ID}/giveaway/${id}/stop`);

  const after = await apiRequest('GET', `/api/${USER_ID}/giveaway/${id}`);
  console.log('After stop:', JSON.stringify(after.data, null, 2));

  // Zkusíme najít entries
  const data = after.data || before.data || {};
  let entries = data.entries || data.participants || data.users || [];
  if (typeof entries === 'string') entries = [];

  const usernames = [...new Set(
    (Array.isArray(entries) ? entries : [])
      .map(e => e.username || e.user || e.name || e)
      .filter(Boolean)
  )];

  console.log('Usernames:', usernames);

  if (usernames.length > 0) {
    const winner = usernames[Math.floor(Math.random() * usernames.length)];
    await sendMessage(`🎉 Výherce soutěže je @${winner}! Získává ${POINTS_REWARD} bodů.`);
  } else {
    await sendMessage('Nikdo se do soutěže nepřihlásil.');
  }

  console.log('Done');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
