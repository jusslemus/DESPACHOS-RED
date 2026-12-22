import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const key = env.SUPABASE_PUBLISHABLE_KEY || '';
  if (key && !key.startsWith('sb_publishable_')) {
    try {
      const parts = key.split('.');
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (parts.length !== 3 || payload.role !== 'anon') throw new Error('invalid role');
    } catch {
      throw new Error('SUPABASE_PUBLISHABLE_KEY debe ser una clave publishable o anon; no uses claves secret o service_role.');
    }
  }
  return {
    define: {
      __SUPABASE_URL__: JSON.stringify(env.SUPABASE_URL || ''),
      __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(env.SUPABASE_PUBLISHABLE_KEY || ''),
    },
  };
});
