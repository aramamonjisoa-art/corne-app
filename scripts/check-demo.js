// Fails the demo build if anything from the real project slipped into dist/:
// the Supabase address or key (read from .env, never printed), or any
// *.supabase.co / Google Books call.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

const secrets = [];
const envFile = path.join(root, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const match = line.match(/^\s*(EXPO_PUBLIC_[A-Z_]+)\s*=\s*(.+?)\s*$/);
    if (match && match[2].length > 8) secrets.push({ name: match[1], value: match[2] });
  }
}
const patterns = [/supabase\.co/, /sb_publishable_/, /googleapis\.com\/books/];

function* files(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else if (/\.(js|html|json|map)$/.test(entry.name)) yield full;
  }
}

let problems = 0;
for (const file of files(dist)) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  for (const { name, value } of secrets) {
    if (text.includes(value)) {
      console.error(`✗ ${rel} contient la valeur de ${name}`);
      problems++;
    }
  }
  for (const pattern of patterns) {
    if (pattern.test(text)) {
      console.error(`✗ ${rel} contient ${pattern}`);
      problems++;
    }
  }
}

if (problems) {
  console.error('La démo contient des données du vrai projet : build arrêté.');
  process.exit(1);
}
console.log('✓ démo vérifiée : aucune adresse ni clé du vrai projet dans dist/.');
