import { useEffect } from 'react';
import { signIn } from './signIn';

// harvardlampoon.com/advertisers shows this app in a frame. That page draws the
// password box; it passes what was typed here, and this app checks it with Firebase.
export const HOSTS = ['https://www.harvardlampoon.com', 'https://harvardlampoon.com'];

export const embedded = window.parent !== window;

const tell = message => window.parent.postMessage({ source: 'lampoon-ads', ...message }, '*');

export function useEmbed(state) {
  useEffect(() => {
    if (!embedded) return undefined;
    tell({ state });
    const listen = async e => {
      if (e.source !== window.parent || !HOSTS.includes(e.origin)) return;
      if (e.data?.type === 'lampoon-ads-hello') tell({ state });
      if (e.data?.type === 'lampoon-ads-password') {
        const error = await signIn(String(e.data.password));
        if (error) tell({ state: 'signed-out', error });
      }
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [state]);
}
