import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const db = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  DatabaseNotConfiguredError: class extends Error {},
  listScenarios: db.list,
  getScenarioById: db.get,
  insertScenario: db.insert,
  updateScenarioById: db.update,
  deleteScenarioById: db.remove,
}));

import { GET as list, POST as create } from "@/app/api/scenarios/route";
import { GET as read, PUT as update, DELETE as remove } from "@/app/api/scenarios/[id]/route";
import { POST as compare } from "@/app/api/scenarios/compare/route";

const id = "11111111-1111-4111-8111-111111111111";
const idB = "22222222-2222-4222-8222-222222222222";
const input = {
  name: "Test workload",
  users: 10,
  trafficCurve: Array(24).fill(80),
  storageGb: 100,
  dataTransferGb: 20,
  requiresOsControl: false,
  mustStayOnCampus: false,
};
const context = (value = id) => ({ params: Promise.resolve({ id: value }) });
const request = (method: string, body?: unknown) =>
  new NextRequest("http://localhost/api/scenarios", {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });

beforeEach(() => vi.resetAllMocks());

describe("Scenario routes with a mocked repository", () => {
  it("creates and updates using server-computed estimates", async () => {
    db.insert.mockResolvedValue({ id });
    db.update.mockResolvedValue({ id });
    const created = await create(request("POST", input));
    expect(created.status).toBe(201);
    expect((await created.json()).shareUrl).toBe(`/scenario/${id}`);
    expect(db.insert.mock.calls[0][0].costComparison.options).toHaveLength(5);
    expect((await update(request("PUT", input), context())).status).toBe(200);
    expect(db.update.mock.calls[0][0]).toBe(id);
    expect(db.update.mock.calls[0][1].elasticity.hourly).toHaveLength(24);
  });

  it("lists, retrieves and deletes repository results", async () => {
    db.list.mockResolvedValue([{ id }]);
    db.get.mockResolvedValue({ id });
    db.remove.mockResolvedValue(true);
    expect((await (await list()).json()).count).toBe(1);
    expect((await (await read(request("GET"), context())).json()).scenario.id).toBe(id);
    expect((await remove(request("DELETE"), context())).status).toBe(200);
    db.get.mockResolvedValue(null);
    db.remove.mockResolvedValue(false);
    expect((await read(request("GET"), context())).status).toBe(404);
    expect((await remove(request("DELETE"), context())).status).toBe(404);
  });

  it("rejects invalid inputs and handles missing comparisons", async () => {
    expect((await create(request("POST", { ...input, trafficCurve: [] }))).status).toBe(400);
    expect((await read(request("GET"), context("invalid"))).status).toBe(400);
    expect((await compare(request("POST", { idA: id, idB: id }))).status).toBe(400);
    db.get.mockResolvedValue(null);
    expect((await compare(request("POST", { idA: id, idB }))).status).toBe(404);
  });
});
