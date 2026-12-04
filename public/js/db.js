// Database layer — Supabase
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export let supabase = null;

export async function initDB() {
  if (!SUPABASE_URL || SUPABASE_URL.startsWith('YOUR_') || !SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.startsWith('YOUR_')) {
    console.error('Supabase is not configured. Fill in SUPABASE_URL and SUPABASE_ANON_KEY in public/js/config.js');
    return;
  }
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (e) {
    console.error('Supabase init failed', e);
  }
}

// --- Auth helpers ---
export async function signUp({ email, password, full_name, vat }) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name, vat } } });
  if (error) throw error;
  return data.user;
}

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data?.session;
}

export async function getUser() {
  const { data } = await supabase.auth.getUser();
  return data?.user;
}

export async function updateProfile({ full_name }) {
  const user = await getUser();
  const { error } = await supabase.from('profiles').update({ full_name }).eq('id', user.id);
  if (error) throw error;
  const { error: metaError } = await supabase.auth.updateUser({ data: { full_name } });
  if (metaError) throw metaError;
}

export async function changePassword({ currentPassword, newPassword }) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function deleteUserData() {
  const user = await getUser();
  await supabase.from('wishlist_items').delete().eq('user_id', user.id);
  await supabase.from('profiles').delete().eq('id', user.id);
  await signOut();
}

// --- Wishlist ---
export async function getWishlist(userId) {
  const { data } = await supabase.from('wishlist_items').select('part_sku').eq('user_id', userId);
  return (data || []).map(d => d.part_sku);
}

export async function addWishlistItem(userId, sku) {
  await supabase.from('wishlist_items').upsert({ user_id: userId, part_sku: sku });
}

export async function removeWishlistItem(userId, sku) {
  await supabase.from('wishlist_items').delete().eq('user_id', userId).eq('part_sku', sku);
}

// --- Password reset (Supabase) ---
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + location.pathname,
  });
  if (error) throw error;
}
