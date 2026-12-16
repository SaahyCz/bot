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

async function sendChatMessage(content) {
  return apiRequest('POST', '/api/kick/message', { content });
}

async function createGiveaway(keyword) {
  // Endpoint podle podpory Kickletu
  return apiRequest('POST', `/api/${USER_ID}/giveaway`, {
    entryType: "keyword",
    keyword: keyword,
    costs: 0,
    inactivityTimeout: 0,
    chatMessage: false
  });
}

async function stopGiveaway(id) {
  return apiRequest('PATCH', `/api/${USER_ID}/giveaway/${id}/stop`);
}

async function getEntries(id) {
  // Tento endpoint může být potřeba doladit podle skutečného API
  return apiRequest('GET', `/api/${USER_ID}/giveaway/${id}/entries`);
}

async function addPoints(username, points) {
  // Potřebuješ kickId – pro jednoduchost tady jen logujeme
  // V reálu bys musel mít kickId a použít /api/stats/{kickId}/points/{viewer}/add/{points}
  console.log(`Would add ${points} points to ${username}`);
  return { success: true };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  if (!TOKEN || !USER_ID) {
    console.error('Missing KICKLET_TOKEN or USER_ID');
    process.exit(1);
  }

  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  console.log('Selected word:', word);

  // 1. Oznámení
  await sendChatMessage(`🎁 Nová soutěž o ${POINTS_REWARD} bodů!`);
  await sendChatMessage(`Napište přesně slovo **${word}** do chatu pro přihlášení. Máte 1 minutu.`);

  // 2. Vytvoření giveaway
  const created = await createGiveaway(word);
  console.log('Create response:', created);

  const giveawayId = created.data?.id || created.data?.giveawayId;
  if (!giveawayId) {
    console.error('Failed to create giveaway');
    return;
  }

  console.log('Giveaway created with ID:', giveawayId);

  // 3. Počkej 60 sekund
  console.log('Waiting 60 seconds...');
  await sleep(60 * 1000);

  // 4. Získej entries a ukonči
  const entriesResult = await getEntries(giveawayId);
  console.log('Entries:', entriesResult);

  await stopGiveaway(giveawayId);
  console.log('Giveaway stopped');

  // 5. Vyhodnocení
  const entries = entriesResult.data?.entries || entriesResult.data || [];
  const usernames = [...new Set(
    (Array.isArray(entries) ? entries : [])
      .map(e => e.username || e.user || e)
      .filter(Boolean)
  )];

  if (usernames.length > 0) {
    const winner = usernames[Math.floor(Math.random() * usernames.length)];
    await addPoints(winner, POINTS_REWARD);
    await sendChatMessage(`🎉 Výherce soutěže je @${winner}! Získává ${POINTS_REWARD} bodů.`);
  } else {
    await sendChatMessage('Nikdo se do soutěže nepřihlásil.');
  }

  console.log('Done');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
