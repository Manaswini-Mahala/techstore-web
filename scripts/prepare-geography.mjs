import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLocationService } from '../src/domain/services/location-service.js';

const filename = fileURLToPath(new URL('../src/data/geography.json', import.meta.url));
const base = 'https://countriesnow.space/api/v0.1';
const key = (path) => new URL(path, base).pathname.replace('/api/v0.1', '') + new URL(path, base).search;

export async function loadOwnedGeography() {
  const data = JSON.parse(await readFile(filename, 'utf8'));
  assert.equal(data.version, 1);
  assert.equal(data.provider, 'countriesnow');
  assert.deepEqual(data.supportedCountries, ['IN', 'US']);
  assert.ok(Number.isSafeInteger(data.fetchedAt) && data.fetchedAt > 0);
  assert.ok(data.responses && typeof data.responses === 'object');
  const service = createLocationService({ fetchImpl: async (url) => {
    const payload = data.responses[key(String(url))];
    assert.ok(payload, 'Geography coverage is incomplete.');
    return new Response(JSON.stringify(payload), { headers: { 'content-type': 'application/json' } });
  } });
  const countries = await service.getCountries();
  for (const country of countries) {
    const states = await service.getStates(country.iso2);
    for (const state of states) {
      const responseKey = `/countries/state/cities/q?country=${encodeURIComponent(country.name)}&state=${encodeURIComponent(state.name)}`;
      assert.ok(Object.hasOwn(data.responses, responseKey), 'Every state must have an explicit coverage result.');
      const payload = data.responses[responseKey];
      if (payload.error === false && Array.isArray(payload.data) && payload.data.length) {
        await service.getCities(country.iso2, state.name);
      } else assert.ok(data.unavailableStates.includes(`${country.iso2}: ${state.name}`));
    }
  }
  return Object.freeze(data);
}

export function serveOwnedGeography(data, request, response) {
  const url = new URL(request.url, 'http://localhost:4191');
  if (!url.pathname.startsWith('/api/geography/')) return false;
  const payload = data.responses[url.pathname.slice('/api/geography'.length) + url.search];
  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET' || !payload) {
    response.statusCode = request.method === 'GET' ? 404 : 405;
    response.end(JSON.stringify({ error: true, msg: 'Location outside validated owned coverage.', data: [] }));
  } else response.end(JSON.stringify(payload));
  return true;
}

async function prepare() {
  const responses = {};
  const fetchImpl = async (url) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error', credentials: 'omit' });
    assert.equal(response.status, 200, 'Geography provider unavailable; no fallback is permitted.');
    const text = await response.text();
    assert.ok(Buffer.byteLength(text) <= 2097152);
    const payload = JSON.parse(text);
    responses[key(String(url))] = payload;
    return new Response(text, { headers: { 'content-type': 'application/json' } });
  };
  const service = createLocationService({ fetchImpl, timeoutMs: 30000 });
  const countries = await service.getCountries();
  const jobs = [];
  for (const country of countries) {
    const states = await service.getStates(country.iso2);
    jobs.push(...states.map((state) => ({ country, state })));
  }
  const unavailableStates = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cursor < jobs.length) {
      const { country, state } = jobs[cursor++];
      try { await service.getCities(country.iso2, state.name); } catch (error) {
        const responseKey = `/countries/state/cities/q?country=${encodeURIComponent(country.name)}&state=${encodeURIComponent(state.name)}`;
        const payload = responses[responseKey];
        if (!payload || (payload.error === false && Array.isArray(payload.data) && payload.data.length)) throw error;
        unavailableStates.push(`${country.iso2}: ${state.name}`);
      }
    }
  }));
  const data = { version: 1, provider: 'countriesnow', fetchedAt: Date.now(),
    supportedCountries: ['IN', 'US'], unavailableStates: unavailableStates.sort(), responses };
  await writeFile(filename, JSON.stringify(data) + '\n');
  await loadOwnedGeography();
  console.log(JSON.stringify({ geographyPrepared: true, countries: countries.length,
    states: jobs.length, unavailableStates: data.unavailableStates }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await prepare();
}
