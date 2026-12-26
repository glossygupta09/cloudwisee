import { existsSync, readFileSync } from "fs";
import path from "path";
import { isDatabaseConfigured } from "./db";

/**
 * Safely resolve the real Git commit hash WITHOUT hardcoding fake values.
 * Priority:
 *  1. VERCEL_GIT_COMMIT_SHA (automatically set by Vercel deployments)
 *  2. GIT_COMMIT_SHA (optional CI/local override)
 *  3. Reading .git/HEAD locally in Node.js (zero shell spawn required)
 */
export function getGitCommitHash(): string {
  const envCommit =
    process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT_SHA;
  if (envCommit && envCommit.trim().length > 0) {
    return envCommit.trim().slice(0, 12);
  }

  try {
    const gitDir = path.join(process.cwd(), ".git");
    const headPath = path.join(gitDir, "HEAD");
    if (!existsSync(headPath)) {
      return "unavailable";
    }
    const headContent = readFileSync(headPath, "utf8").trim();
    if (!headContent.startsWith("ref:")) {
      // Detached HEAD — already a commit SHA
      return headContent.slice(0, 12);
    }
    const refRelative = headContent.replace("ref:", "").trim();
    const refPath = path.join(gitDir, refRelative);
    if (existsSync(refPath)) {
      return readFileSync(refPath, "utf8").trim().slice(0, 12);
    }
    // Check packed-refs fallback
    const packedRefsPath = path.join(gitDir, "packed-refs");
    if (existsSync(packedRefsPath)) {
      const lines = readFileSync(packedRefsPath, "utf8").split("\n");
      const match = lines.find(
        (line) => line.endsWith(` ${refRelative}`) && !line.startsWith("#")
      );
      if (match) {
        return match.split(" ")[0].slice(0, 12);
      }
    }
  } catch {
    return "unavailable";
  }

  return "unavailable";
}

/**
 * Shared health payload returned by both GET /health and GET /api/health
 */
export function buildHealthPayload() {
  const rollNo = process.env.ROLL_NO?.trim() || "UNSET";
  return {
    status: "ok",
    roll_no: rollNo,
    problem: 2,
    commit: getGitCommitHash(),
    service: "cloudwise",
    databaseConfigured: isDatabaseConfigured(),
    timestamp: new Date().toISOString(),
  };
}
