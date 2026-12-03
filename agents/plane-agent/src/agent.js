import { chat } from "./deepinfra.js";
import { getIssue, issueText } from "./plane.js";

const SYSTEM =
  "You are an engineering project-management assistant embedded in Plane. " +
  "Be concise, concrete, and actionable. Never invent facts not present in the issue.";

export async function summarizeIssue(projectId, issueId) {
  const issue = await getIssue(projectId, issueId);
  const content = await chat([
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content:
        `Summarize this work item for a teammate picking it up.\n\n${issueText(issue)}\n\n` +
        "Return 3-5 bullet points: what it is, current state, and the next concrete step.",
    },
  ]);
  return { issueId, name: issue.name, summary: content };
}

export async function triageIssue(projectId, issueId) {
  const issue = await getIssue(projectId, issueId);
  const content = await chat(
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content:
          `Triage this work item.\n\n${issueText(issue)}\n\n` +
          'Respond with JSON only: {"priority":"urgent|high|medium|low|none",' +
          '"labels":[string],"state":"backlog|todo|in_progress|done|cancelled",' +
          '"reasoning":string}. Base choices only on the text provided.',
      },
    ],
    { json: true, temperature: 0 }
  );
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("Agent triage returned non-JSON");
  }
  return { issueId, name: issue.name, ...parsed };
}
