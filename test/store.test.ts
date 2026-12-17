import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cachePath, loadIndex, saveIndex } from "../src/store.js";
import { INDEX_VERSION, type RepoIndex } from "../src/types.js";

function index(root: string): RepoIndex {
  return {
    version: INDEX_VERSION,
    root,
    generatedAt: new Date().toISOString(),
    files: [],
    relations: [],
    totalTokens: 0,
    totalBytes: 0,
  };
}

describe("index store", () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "contextflux-store-")));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it("round-trips an index through an atomic write", async () => {
    await saveIndex(index(root));
    const loaded = await loadIndex(root);
    expect(loaded?.root).toBe(root);
    expect(loaded?.version).toBe(INDEX_VERSION);
  });

  it("rejects an index with a different version or root", async () => {
    await saveIndex(index(root));
    const raw = JSON.parse(await fs.readFile(cachePath(root), "utf8")) as Record<string, unknown>;
    raw["version"] = -1;
    await fs.writeFile(cachePath(root), JSON.stringify(raw));
    expect(await loadIndex(root)).toBeUndefined();

    await saveIndex({ ...index(root), root: `${root}-elsewhere` });
    expect(await loadIndex(root)).toBeUndefined();
  });

  it("returns undefined when no cache exists", async () => {
    expect(await loadIndex(root)).toBeUndefined();
  });
});
