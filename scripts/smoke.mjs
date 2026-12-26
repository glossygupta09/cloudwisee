import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

// Run against the production build. This check never writes to the database.
const port = 3101;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "start", "-p", String(port),
], { stdio: ["ignore", "pipe", "pipe"] });
let output = "";
server.stdout.on("data", (chunk) => { output += chunk; });
server.stderr.on("data", (chunk) => { output += chunk; });

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(output || "Server stopped");
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(500);
  }
  assert(ready, `Server did not start. ${output}`);
  for (const path of ["/", "/analyze", "/dashboard", "/how-we-decide",
    "/concepts", "/scenarios", "/compare"]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    console.log(`${path} 200`);
  }
  for (const path of ["/health", "/api/health"]) {
    const response = await fetch(base + path);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.problem, 2);
    assert.equal(typeof body.roll_no, "string");
    assert.equal(typeof body.commit, "string");
    console.log(`${path} 200 (roll_no=${body.roll_no}, commit=${body.commit})`);
  }
  const response = await fetch(base + "/api/estimate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Smoke test", users: 20, trafficCurve: Array(24).fill(80),
      storageGb: 10, dataTransferGb: 5, requiresOsControl: false,
      mustStayOnCampus: false,
    }),
  });
  const estimate = await response.json();
  assert.equal(response.status, 200);
  assert.equal(estimate.costComparison.options.length, 5);
  assert.equal(estimate.costComparison.minRps, 80);
  assert.equal(estimate.elasticity.hourly.length, 24);
  console.log("/api/estimate 200 (5 options, 24 hours)");
} finally {
  server.kill();
}
