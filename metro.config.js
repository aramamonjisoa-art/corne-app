// Metro config. Unchanged for the real app; in the portfolio demo
// (EXPO_PUBLIC_DEMO=1) the modules that talk to Supabase or to the book
// APIs are swapped for in-memory versions with fictional data.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (process.env.EXPO_PUBLIC_DEMO === '1') {
  // The demo must never carry the real project's address or keys.
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;

  const swaps = {
    '@/lib/supabase': 'src/demo/supabase.ts',
    '@/lib/auth': 'src/demo/auth.tsx',
    '@/lib/books': 'src/demo/books.ts',
    '@/lib/lookup': 'src/demo/lookup.ts',
    '@/lib/goodreads': 'src/demo/goodreads.ts',
  };
  const upstream = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    const swap = swaps[moduleName];
    if (swap) return { type: 'sourceFile', filePath: path.join(__dirname, swap) };
    return (upstream ?? context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = config;
