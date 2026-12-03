import http from "node:http";
import { config, assertConfig } from "./config.js";
import { summarizeIssue, triageIssue } from "./agent.js";

const ID_RE = /^[A-Za-z0-9-]{1,64}$/;
const ALLOWED_ORIGIN = process.env.AGENT_ALLOWED_ORIGIN || config.plane.baseUrl || "*";

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 1_000_000) reject(new Error("body too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function authorized(req) {
  if (!config.authToken) return true;
  return req.headers.authorization === `Bearer ${config.authToken}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "OPTIONS") return send(res, 204, {});
  if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true });

  if (req.method === "POST" && (url.pathname === "/agent/summarize" || url.pathname === "/agent/triage")) {
    if (!authorized(req)) return send(res, 401, { error: "unauthorized" });
    try {
      const raw = await readBody(req);
      let body;
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        return send(res, 400, { error: "invalid JSON" });
      }
      const { projectId, issueId } = body || {};
      if (!ID_RE.test(String(projectId)) || !ID_RE.test(String(issueId))) {
        return send(res, 400, { error: "projectId and issueId must be alphanumeric ids" });
      }
      const result =
        url.pathname === "/agent/summarize"
          ? await summarizeIssue(projectId, issueId)
          : await triageIssue(projectId, issueId);
      return send(res, 200, result);
    } catch (err) {
      return send(res, 500, { error: String(err.message || err) });
    }
  }
  return send(res, 404, { error: "not found" });
});

try {
  assertConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
server.listen(config.port, () => console.log(`plane-agent listening on :${config.port}`));
