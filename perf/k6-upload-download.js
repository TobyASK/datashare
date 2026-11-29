// Test de performance k6 : envoi puis téléchargement d'un fichier de 1 Mo.
// Lancer (k6 installé) : k6 run perf/k6-upload-download.js
// Le back doit tourner ; adresse par défaut http://localhost:8086, modifiable avec BASE_URL.
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  // 5 utilisateurs virtuels pendant 30 secondes
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],          // moins de 1 % d'erreurs
    'http_req_duration{name:upload}': ['p(95)<1000'],   // 95 % des envois en moins de 1 s
    'http_req_duration{name:download}': ['p(95)<500']   // 95 % des téléchargements en moins de 0,5 s
  }
};

const BASE = __ENV.BASE_URL || 'http://localhost:8086';
const FICHIER = open('./fichier-1mo.bin', 'b');

export function setup() {
  const email = `perf-${Date.now()}@example.com`;
  const res = http.post(`${BASE}/api/auth/register`,
    JSON.stringify({ email, password: 'motdepasse123' }),
    { headers: { 'Content-Type': 'application/json' } });
  return { token: res.json('token') };
}

export default function (data) {
  const auth = { Authorization: `Bearer ${data.token}` };

  const up = http.post(`${BASE}/api/files`,
    { file: http.file(FICHIER, 'perf.bin', 'application/octet-stream'), expirationDays: '1' },
    { headers: auth, tags: { name: 'upload' } });
  check(up, { 'envoi 201': (r) => r.status === 201 });

  if (up.status === 201) {
    const token = up.json('shareToken');
    const down = http.get(`${BASE}/api/share/${token}/download`, { tags: { name: 'download' } });
    check(down, { 'téléchargement 200': (r) => r.status === 200 });
  }
  sleep(0.5);
}
