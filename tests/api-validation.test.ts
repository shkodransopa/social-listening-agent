// Every API route checks its input with Zod before it calls Bluesky, Groq or the database.
// These tests send wrong input and expect a 400, so they never reach the network.
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as draft } from "@/app/api/draft/route";
import { DELETE as deleteLead, PATCH as updateLead } from "@/app/api/leads/[id]/route";
import { GET as listLeads, POST as saveLead } from "@/app/api/leads/route";
import { POST as search } from "@/app/api/search/route";

// A JSON request like the one the page sends
function jsonRequest(path: string, body: unknown, method = "POST") {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

// A person the panel could save; each test breaks one field
const person = {
  platform: "bluesky",
  authorHandle: "sample.test",
  authorName: "Sample Person",
  postUrl: "https://bsky.app/profile/sample.test/post/abc123",
  postText: "We just brought our daughter home.",
  postedAt: "2026-11-30T10:00:00.000Z",
  lifeEvent: "new_baby",
  sensitive: false,
  message: "Congratulations!\n— Alex at Amanet",
  status: "approved",
};

describe("POST /api/search", () => {
  it.each([
    ["no body", "not json"],
    ["no keywords", { keywords: [] }],
    ["a keyword that is too short", { keywords: ["a"] }],
    ["more than 10 keywords", { keywords: Array.from({ length: 11 }, (_, i) => `keyword ${i}`) }],
    ["more than 30 days", { keywords: ["new baby"], days: 31 }],
  ])("refuses %s", async (_name, body) => {
    const response = await search(jsonRequest("/api/search", body));
    expect(response.status).toBe(400);
  });
});

describe("POST /api/draft", () => {
  it("refuses a request without the post", async () => {
    const response = await draft(jsonRequest("/api/draft", { lifeEvent: "new_baby", name: "Sam" }));
    expect(response.status).toBe(400);
  });

  it("refuses 'none', which is not a life event", async () => {
    const body = { lifeEvent: "none", sensitive: false, name: "Sam", postText: "Hello", signature: "Alex at Amanet" };
    const response = await draft(jsonRequest("/api/draft", body));
    expect(response.status).toBe(400);
  });

  it("refuses a request that does not say if the post is sensitive", async () => {
    const body = { lifeEvent: "other", name: "Sam", postText: "My husband died", signature: "Alex at Amanet" };
    const response = await draft(jsonRequest("/api/draft", body));
    expect(response.status).toBe(400);
  });
});

describe("POST /api/leads", () => {
  it.each([
    ["a link that is not a Bluesky post", { ...person, postUrl: "javascript:alert(1)" }],
    ["an approved person without a message", { ...person, message: "   " }],
    ["a status that cannot be saved directly", { ...person, status: "contacted" }],
    ["an unknown life event", { ...person, lifeEvent: "new_car" }],
    ["no sensitive flag", { ...person, sensitive: undefined }],
  ])("refuses %s", async (_name, body) => {
    const response = await saveLead(jsonRequest("/api/leads", body));
    expect(response.status).toBe(400);
  });
});

describe("GET /api/leads", () => {
  it("refuses an unknown status", async () => {
    const response = await listLeads(new NextRequest("http://localhost/api/leads?status=sent"));
    expect(response.status).toBe(400);
  });
});

describe("PATCH and DELETE /api/leads/[id]", () => {
  const context = (id: string) => ({ params: Promise.resolve({ id }) });
  const validId = "ab8afc23-9206-407b-9c84-b12882b70dad";

  it("refuses an id that is not a uuid", async () => {
    const response = await updateLead(jsonRequest("/api/leads/abc", { status: "contacted" }, "PATCH"), context("abc"));
    expect(response.status).toBe(400);
    const deleted = await deleteLead(new Request("http://localhost/api/leads/abc", { method: "DELETE" }), context("abc"));
    expect(deleted.status).toBe(400);
  });

  it("refuses an unknown status", async () => {
    const response = await updateLead(
      jsonRequest(`/api/leads/${validId}`, { status: "sent" }, "PATCH"),
      context(validId),
    );
    expect(response.status).toBe(400);
  });
});
