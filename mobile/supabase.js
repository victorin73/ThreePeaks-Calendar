import 'react-native-url-polyfill/auto';
import { createClient, processLock } from '@supabase/supabase-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import config from './supabase-config.json';

// Supabase uses Web Crypto to generate the PKCE verifier and SHA-256 challenge.
globalThis.crypto ??= {};
globalThis.crypto.getRandomValues ??= Crypto.getRandomValues;
globalThis.crypto.subtle ??= {};
globalThis.crypto.subtle.digest ??= (algorithm, bytes) =>
  Crypto.digest(algorithm, bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes);

export const supabase = createClient(config.url, config.key, {
  auth: {
    storage: {
      getItem: SecureStore.getItemAsync,
      setItem: SecureStore.setItemAsync,
      removeItem: SecureStore.deleteItemAsync,
    },
    lock: processLock,
    flowType: 'pkce',
    detectSessionInUrl: false,
  },
});

export async function signIn() {
  const redirectTo = 'threepeakscalendar://auth/callback';
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return;
  const callback = new URL(result.url);
  if (callback.protocol !== 'threepeakscalendar:' || callback.hostname !== 'auth' || callback.pathname !== '/callback') {
    throw new Error('Redirectionare Google neasteptata.');
  }
  const code = callback.searchParams.get('code');
  if (!code) throw new Error(callback.searchParams.get('error_description') || 'Autentificarea nu a returnat un cod.');
  const exchange = await supabase.auth.exchangeCodeForSession(code);
  if (exchange.error) throw exchange.error;
}
