// If the writer was cut off while it should be running, start it again.
import { state, kick } from '../lib/writer.mjs';
import { env } from '../lib/core.mjs';
export default async () => { try { const w = await state(); if (w?.running && Date.now() - Date.parse(w.beat) > 6 * 6e4) await kick(env('URL'), w.run); } catch (e) { console.error('watch', String(e?.message).slice(0, 200)); } };
export const config = { schedule: '*/15 * * * *' };
