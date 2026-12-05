import { createRuntime } from './server.js';
const { LEASH_RUNTIME_URL, LEASH_RUNTIME_SECRET, LEASH_AGENT_SEED, HOST, PORT } = process.env;
if (!LEASH_RUNTIME_URL || !LEASH_RUNTIME_SECRET || !LEASH_AGENT_SEED)
  throw Error('Configure the public runtime URL and both runtime secrets');
createRuntime({
  origin: LEASH_RUNTIME_URL,
  secret: LEASH_RUNTIME_SECRET,
  seed: LEASH_AGENT_SEED,
}).listen(Number(PORT ?? 3003), HOST ?? '127.0.0.1');
