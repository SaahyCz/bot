const https = require('https');

const TOKEN = process.env.KICKLET_TOKEN;
const USER_ID = process.env.USER_ID;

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
        console.log('Response:', data || '(empty)');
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

async function main() {
  if (!TOKEN || !USER_ID) {
    console.error('Missing secrets');
    process.exit(1);
  }

  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  console.log('Word:', word);

  const bodies = [
    { entryType: "keyword", keyword: word, costs: 0 },
    { entryType: "keyword", keyword: word, costs: 0, chatMessage: false },
    { entryType: "keyword", keyword: word, costs: 0, inactivityTimeout: 0 },
    { entryType: "keyword", keyword: word },
    { type: "keyword", keyword: word, costs: 0 },
    { keyword: word, costs: 0 },
  ];

  for (const body of bodies) {
    console.log('\nTrying body:', JSON.stringify(body));
    const result = await apiRequest('POST', `/api/${USER_ID}/giveaway`, body);
    if (result.status >= 200 && result.status < 300) {
      console.log('SUCCESS!');
      console.log(result);
      return;
    }
  }

  console.log('\nAll attempts failed.');
}

main().catch(console.error);
