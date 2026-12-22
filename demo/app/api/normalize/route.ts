import { spawn } from "node:child_process";
import path from "node:path";
import { savedOnly } from "@/lib/mode";

const MAX_CHARS = 10_000;
const TIMEOUT_MS = 180_000;

// The demo runs the Python package from the repository's own virtual environment.
function pythonPath(): string {
  if (process.env.NORMALIZER_PYTHON) return process.env.NORMALIZER_PYTHON;
  const venv = path.resolve(process.cwd(), "..", ".venv");
  return process.platform === "win32"
    ? path.join(venv, "Scripts", "python.exe")
    : path.join(venv, "bin", "python");
}

function runNormalizer(message: string): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    // The message goes in on stdin, never as an argument, and no shell is involved.
    const child = spawn(
      pythonPath(),
      ["-m", "dispute_normalizer", "-", "--backend", "ollama", "--show-model"],
      { env: { ...process.env, PYTHONIOENCODING: "utf-8" }, windowsHide: true },
    );
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), TIMEOUT_MS);
    // Decode as a stream, so a character split across two chunks is not garbled.
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    // If Python dies early the pipe breaks. "close" or "error" reports it; this stops the server crashing.
    child.stdin.on("error", () => {});
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    child.stdin.end(message, "utf8");
  });
}

export async function POST(request: Request) {
  if (savedOnly) return Response.json({ error: "The public demo shows saved answers only." }, { status: 404 });
  // A page on another site can post plain text here without asking, but not JSON.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Send JSON." }, { status: 415 });
  }
  let message: unknown;
  try {
    ({ message } = await request.json());
  } catch {
    return Response.json({ error: "Send JSON like {\"message\": \"...\"}." }, { status: 400 });
  }
  if (typeof message !== "string") {
    return Response.json({ error: "message must be text." }, { status: 400 });
  }
  if (message.length > MAX_CHARS) {
    return Response.json({ error: `Messages over ${MAX_CHARS} characters are not accepted.` }, { status: 413 });
  }

  const started = Date.now();
  try {
    const { code, stdout, stderr } = await runNormalizer(message);
    if (code !== 0) {
      console.error("normalizer failed", code, stderr.slice(-2000));
      return Response.json({ error: "The normalizer stopped with an error. See the server log." }, { status: 500 });
    }
    return Response.json({ ...JSON.parse(stdout), seconds: (Date.now() - started) / 1000 });
  } catch (e) {
    console.error("could not start the normalizer", e);
    return Response.json(
      { error: "Could not start Python. Create ../.venv as the README says, or set NORMALIZER_PYTHON." },
      { status: 500 },
    );
  }
}
