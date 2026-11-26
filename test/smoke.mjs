// End-to-end check of the connector against a running VectCutAPI helper.
// Builds a project from two local clips and a title, saves it, and inspects what was written.
// Usage: node test/smoke.mjs <clip1> <clip2> <output folder>
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const [clip1, clip2, outDir] = process.argv.slice(2).map((p) => path.resolve(p));
if (!outDir) { console.error("usage: node test/smoke.mjs <clip1> <clip2> <output folder>"); process.exit(2); }
const server = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "index.js");
const failures = [];
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failures.push(what); };

const transport = new StdioClientTransport({ command: process.execPath, args: [server], env: { ...process.env, CAPCUT_API_URL: process.env.CAPCUT_API_URL ?? "http://127.0.0.1:9001" } });
const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(transport);

const tools = (await client.listTools()).tools.map((t) => t.name);
check(tools.length === 13, `connector lists 13 tools (got ${tools.length})`);

const call = async (name, args) => {
  const r = await client.callTool({ name, arguments: { response_format: "json", ...args } });
  const text = r.content?.[0]?.text ?? "";
  let json = null; try { json = JSON.parse(text); } catch { /* an error message, not JSON */ }
  return { failed: Boolean(r.isError) || json === null, json, text };
};

const draft = await call("capcut_create_draft", { width: 1920, height: 1080 });
const id = draft.json?.draft_id;
check(Boolean(id), `create_draft returns a draft id (${id ?? draft.text.slice(0, 120)})`);

if (id) {
  const a = await call("capcut_add_video", { draft_id: id, video_url: clip1, start: 0, end: 6 });
  check(!a.failed, `add_video accepts a local file path: ${clip1}`);
  const b = await call("capcut_add_video", { draft_id: id, video_url: clip2, start: 0, end: 5, target_start: 6 });
  check(!b.failed, "a second clip can follow the first (target_start)");
  const bad = await call("capcut_add_video", { draft_id: id, video_url: "missing-file.mp4", start: 0, end: 1, target_start: 11 });
  check(bad.failed, "a path that does not exist is rejected");
  const t = await call("capcut_add_text", { draft_id: id, text: "My first cut", start: 0.5, end: 5, font_size: 12 });
  check(!t.failed, "add_text works");
  const s = await call("capcut_save_draft", { draft_id: id, draft_folder: outDir });
  check(!s.failed, `save_draft succeeds (${s.text.slice(0, 160).replace(/\s+/g, " ")})`);

  const folder = path.join(outDir, id);
  const info = path.join(folder, "draft_info.json");
  check(fs.existsSync(info), `project file exists: ${info}`);
  if (fs.existsSync(info)) {
    const project = JSON.parse(fs.readFileSync(info, "utf8"));
    const segments = (type) => project.tracks.filter((x) => x.type === type).reduce((n, x) => n + x.segments.length, 0);
    check(segments("video") === 2, `two video clips on the timeline (got ${segments("video")})`);
    check(segments("text") === 1, `one title on the timeline (got ${segments("text")})`);
    check(project.duration === 11_000_000, `project is 11 seconds long (got ${project.duration / 1e6}s)`);
    const assets = path.join(folder, "assets", "video");
    const copied = fs.existsSync(assets) ? fs.readdirSync(assets).length : 0;
    check(copied === 2, `both clips were copied into the project (got ${copied})`);
    const sizes = project.materials.videos.map((v) => `${v.width}x${v.height}`);
    check(sizes.every((x) => x === "1920x1080"), `clip sizes were read: ${sizes.join(", ")}`);
  }
}

await client.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nAll checks passed");
process.exit(failures.length ? 1 : 0);
