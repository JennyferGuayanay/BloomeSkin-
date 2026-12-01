export default ({ config }) => {
  const clave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (clave && !clave.startsWith('sb_publishable_')) {
    throw new Error('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY debe contener una clave publicable de Supabase.');
  }
  return config;
};
