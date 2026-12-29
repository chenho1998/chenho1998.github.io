// Talks to the online ranking (ranking/worker.js). If it can't be reached, every call gives null and the game carries on without it.
export function ranking(url, device) {
  let run = null;
  const ask = async (path, body) => { try { const r = await fetch(url + path, { signal: AbortSignal.timeout(8000), ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (r.ok) return await r.json(); return r.status === 409 && (await r.json()).error === 'taken' ? { taken: true } : null; } catch { return null; } };
  return {
    on: !!url,
    async claim(name) { const r = url ? await ask('/name', { device, name }) : null; return r ? !r.taken : null; },   // true: the name is yours. false: someone else has it. null: nobody could be asked
    start() { run = url ? ask('/run', {}) : null; },                                       // the server notes when a game starts, so a score can't arrive from nowhere
    async send(name, way, score, round) { const r = await run; run = null; return r && score > 0 ? ask('/score', { run: r.run, device, name, way, score, round }) : null; },
    top: way => url ? ask('/top?way=' + way) : Promise.resolve(null),
  };
}
