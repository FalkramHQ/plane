import { config } from "./config.js";

async function planeGet(path) {
  if (!config.plane.baseUrl || !config.plane.apiToken) throw new Error("Plane API not configured");
  const res = await fetch(`${config.plane.baseUrl}/api/v1${path}`, {
    headers: { "X-API-Key": config.plane.apiToken, Accept: "application/json" },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Plane ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

export function getIssue(projectId, issueId) {
  return planeGet(`/workspaces/${config.plane.workspaceSlug}/projects/${projectId}/issues/${issueId}/`);
}

export function listIssues(projectId, { limit = 50 } = {}) {
  return planeGet(`/workspaces/${config.plane.workspaceSlug}/projects/${projectId}/issues/?limit=${limit}`);
}

export function stripHtml(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function issueText(issue) {
  const desc = issue.description_stripped || stripHtml(issue.description_html) || issue.description || "";
  return `Title: ${issue.name}\nDescription: ${desc}`.slice(0, 6000);
}
