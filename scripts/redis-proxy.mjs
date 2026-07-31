// Minimal HTTP → Redis proxy that mimics the Upstash REST API
// Needed because @upstash/redis v1 speaks HTTP REST, not the Redis wire protocol.
// Run: node scripts/redis-proxy.mjs
import http from "node:http";
import { Redis } from "ioredis";

const TOKEN = process.env.SRH_TOKEN || "example_token";
const REDIS_URL = process.env.SRH_CONNECTION_STRING || "redis://localhost:6379";
const PORT = parseInt(process.env.PORT || "8079", 10);

const redis = new Redis(REDIS_URL);
redis.on("error", (err) => console.error("Redis error:", err.message));

function auth(req) {
  const authHeader = req.headers["authorization"] || "";
  return authHeader === `Bearer ${TOKEN}`;
}

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function handle(req, res) {
  if (!auth(req)) {
    return json(res, 401, { error: "Unauthorized" });
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname.replace(/^\/+|\/+$/g, "");

  try {
    // GET /get/{key}
    if (req.method === "GET" && path.startsWith("get/")) {
      const key = path.slice(4);
      const val = await redis.get(key);
      return json(res, 200, { result: val });
    }

    // GET /exists/{key}
    if (req.method === "GET" && path.startsWith("exists/")) {
      const key = path.slice(7);
      const exists = await redis.exists(key);
      return json(res, 200, { result: exists });
    }

    // POST /set/{key}
    if (req.method === "POST" && path.startsWith("set/")) {
      const key = path.slice(4);
      const body = await readBody(req);
      const result = await redis.set(key, body);
      return json(res, 200, { result });
    }

    // POST /del/{key}
    if (req.method === "POST" && path.startsWith("del/")) {
      const key = path.slice(4);
      const result = await redis.del(key);
      return json(res, 200, { result });
    }

    // POST /incr/{key}
    if (req.method === "POST" && path.startsWith("incr/")) {
      const key = path.slice(5);
      const result = await redis.incr(key);
      return json(res, 200, { result });
    }

    // POST /expire/{key}
    if (req.method === "POST" && path.startsWith("expire/")) {
      const parts = path.split("/");
      const key = parts[1];
      const seconds = parseInt(await readBody(req), 10);
      const result = await redis.expire(key, seconds);
      return json(res, 200, { result });
    }

    // POST /eval  (for Lua scripts via evalsha)
    if (req.method === "POST" && path === "pipeline") {
      // pipeline support: body is JSON array of [method, ...args]
      const body = await readBody(req);
      const commands = JSON.parse(body);
      const pipeline = redis.pipeline();
      for (const [cmd, ...args] of commands) {
        pipeline[cmd.toLowerCase()](...args);
      }
      const results = await pipeline.exec();
      const mapped = results?.map(([err, val]) =>
        err ? { error: err.message } : { result: val }
      ) || [];
      return json(res, 200, mapped);
    }

    if (req.method === "POST" && path.startsWith("eval/")) {
      const parts = path.split("/");
      const script = parts[1]; // sha or "eval"
      const numKeys = parseInt(parts[2] || "0", 10);
      const body = await readBody(req);
      const args = JSON.parse(body);
      const keys = args.slice(0, numKeys);
      const argv = args.slice(numKeys);
      // Use evalsha if it looks like a SHA, otherwise eval
      const result = /^[0-9a-f]{40}$/i.test(script)
        ? await redis.evalsha(script, keys.length, ...keys, ...argv)
        : await redis.eval(script, keys.length, ...keys, ...argv);
      return json(res, 200, { result });
    }

    // POST /script/load — load a Lua script, return SHA
    if (req.method === "POST" && path === "script/load") {
      const script = await readBody(req);
      const sha = await redis.script("LOAD", script);
      return json(res, 200, { result: sha });
    }

    // Fallback
    return json(res, 404, { error: `Unknown endpoint: ${req.method} /${path}` });
  } catch (err) {
    console.error("Proxy error:", err.message);
    return json(res, 500, { error: err.message });
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const server = http.createServer(handle);
server.listen(PORT, () => {
  console.log(`Redis HTTP proxy listening on http://localhost:${PORT}`);
  console.log(`Redis backend: ${REDIS_URL}`);
  console.log(`Token: ${TOKEN}`);
});
