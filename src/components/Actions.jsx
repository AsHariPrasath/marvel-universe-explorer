import { useState } from 'react';
import { Share2, Check, Star, Flag } from 'lucide-react';
import { api, useApi, useApiMutation } from '../lib/api.js';
import { useAppStore } from '../store.js';

export function ShareButton({ title, path }) {
  const [done, setDone] = useState(false);
  const url = `${window.location.origin}${path ?? window.location.pathname}`;
  async function share() {
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) await navigator.share({ title, url });
      else await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* user cancelled */
    }
  }
  return (
    <button className="btn" onClick={share} aria-label="Copy link">
      {done ? <Check className="size-4 text-emerald-400" /> : <Share2 className="size-4" />}
      {done ? 'Link copied' : 'Share'}
    </button>
  );
}

export function FavoriteButton({ id }) {
  const { data } = useApi(`/me/state/${id}`);
  const fav = useApiMutation((on) => api(`/me/favorites/${id}`, { method: on ? 'PUT' : 'DELETE' }), [`/me`]);
  const rev = useApiMutation((on) => api(`/me/revision/${id}`, { method: on ? 'PUT' : 'DELETE' }), [`/me`]);
  return (
    <>
      <button className="btn" onClick={() => fav.mutate(!data?.favorite)} aria-pressed={!!data?.favorite}>
        <Star className={`size-4 ${data?.favorite ? 'fill-gold text-gold' : ''}`} /> {data?.favorite ? 'Saved' : 'Save'}
      </button>
      <button className="btn" onClick={() => rev.mutate(!data?.revision)} aria-pressed={!!data?.revision} title="Mark this to revise before Doomsday">
        <Flag className={`size-4 ${data?.revision ? 'fill-brand text-brand' : ''}`} /> {data?.revision ? 'Revising' : 'Revise later'}
      </button>
    </>
  );
}
