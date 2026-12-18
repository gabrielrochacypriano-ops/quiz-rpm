// Corrige respostas escritas dos idiomas com o Claude Haiku (o modelo mais barato da Anthropic).
// O app só chama esta função quando a resposta não bate com a esperada.
// Deploy: firebase functions:secrets:set ANTHROPIC_API_KEY  →  firebase deploy --only functions
// Depois copie a URL da função "corrigir" para CFG.iaUrl no index.html.
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
admin.initializeApp();
const KEY = defineSecret('ANTHROPIC_API_KEY');
const MODELO = 'claude-haiku-5-5';
const DOMINIO = '@rpmdobrasil.com.br';

function prompt(q) {
  return 'Você corrige exercícios de ' + q.lang + ' de um curso para brasileiros. Responda só com JSON: {"correta": true|false, "comentario": "frase curta em português"}.\n' +
    (q.tipo === 'transcricao'
      ? 'O aluno ouviu um áudio e escreveu o que entendeu. Áudio: "' + q.esperado + '". Aluno escreveu: "' + q.resposta + '". Está correta se tiver as mesmas palavras do áudio; ignore pontuação, maiúsculas e pequenos erros de digitação; aceite contrações equivalentes (ex.: I am = I\'m). Recuse palavras trocadas, faltando ou a mais.'
      : 'Frase em português: "' + q.pt + '". Tradução de referência: "' + q.esperado + '". Tradução do aluno: "' + q.resposta + '". Está correta se for uma tradução certa e natural com o mesmo sentido, mesmo com palavras ou estrutura diferentes (ex.: "Do you like dancing?" = "Do you like to dance?"; grafia britânica ou americana; contrações). Recuse erros de gramática, tempo verbal que muda o sentido, palavras erradas ou partes faltando. Seja rigoroso, mas justo.') +
    ' No comentário, se estiver errada, diga em poucas palavras o erro principal; se estiver certa, deixe vazio.';
}

exports.corrigir = onRequest({ secrets: [KEY], cors: true, region: 'southamerica-east1', maxInstances: 5 }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const tok = String(req.get('Authorization') || '').replace(/^Bearer /, '');
    const u = await admin.auth().verifyIdToken(tok);
    if (!String(u.email || '').toLowerCase().endsWith(DOMINIO)) return res.status(403).end();
  } catch (e) { return res.status(401).end(); }
  const q = req.body || {};
  for (const k of ['lang', 'tipo', 'esperado', 'resposta']) if (typeof q[k] !== 'string' || q[k].length > 400) return res.status(400).end();
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': KEY.value(), 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODELO, max_tokens: 120, messages: [{ role: 'user', content: prompt(q) }] })
  });
  if (!r.ok) return res.status(502).json({ erro: 'ia' });
  const j = await r.json();
  const txt = (j.content || []).map(c => c.text || '').join('');
  try { const m = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); return res.json({ correta: !!m.correta, comentario: String(m.comentario || '').slice(0, 160) }); }
  catch (e) { return res.status(502).json({ erro: 'formato' }); }
});
