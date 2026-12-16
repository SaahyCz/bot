const https = require('https');

const TOKEN = process.env.KICKLET_TOKEN;
const USER_ID = process.env.USER_ID;
const KICK_ID = process.env.KICK_ID;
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
        console.log('Response:', data || '(empty)');
        try {
          resolve({ status: res.statusCode, data: data ? JSON.parse(data) : null });
        } catch (e) {
          resolve({ status: res.statusCode, data: null });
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

async function addPoints(username, points) {
  console.log('Trying to add points to:', username);
  console.log('KICK_ID is set:', !!KICK_ID);

  if (!KICK_ID) {
    console.log('KICK_ID missing');
    return;
  }

  const path = `/api/stats/${KICK_ID}/points/${encodeURIComponent(username)}/add/${points}`;
  console.log('Points path:', path);
  return apiRequest('PATCH', path);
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
    console.error('Failed to create');
    return;
  }

  console.log('Waiting 60s...');
  await sleep(60 * 1000);

  const entriesRes = await apiRequest('GET', `/api/${USER_ID}/giveaway/${id}/entry`);
  const entries = entriesRes.data?.entries || [];
  const usernames = entries.map(e => e.username).filter(Boolean);

  await apiRequest('PATCH', `/api/${USER_ID}/giveaway/${id}/stop`);

  if (usernames.length > 0) {
    const winner = usernames[Math.floor(Math.random() * usernames.length)];
    console.log('Winner:', winner);
    const pointsResult = await addPoints(winner, POINTS_REWARD);
    console.log('Points result:', pointsResult);
    await sendMessage(`🎉 Výherce soutěže je @${winner}! Získává ${POINTS_REWARD} bodů.`);
  } else {
    await sendMessage('Nikdo se do soutěže nepřihlásil.');
  }
}

main().catch(console.error);
