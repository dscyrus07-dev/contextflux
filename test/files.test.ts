import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { discoverFiles, parseStatusPaths } from "../src/files.js";

describe("parseStatusPaths", () => {
  it("skips the second record emitted for a rename under -z", () => {
    // `git status --porcelain -z` emits "R  <new>\0<old>" for renames.
    const output = " M src/a.ts\0R  src/new.ts\0src/old.ts\0?? notes.txt\0";
    expect(parseStatusPaths(output)).toEqual(["src/a.ts", "src/new.ts", "notes.txt"]);
  });

  it("normalizes separators and quoted-format rename arrows", () => {
    expect(parseStatusPaths("M  src\\dir\\b.ts")).toEqual(["src/dir/b.ts"]);
    expect(parseStatusPaths("R  old.ts -> new.ts")).toEqual(["new.ts"]);
  });

  it("ignores empty records and status-free fragments", () => {
    expect(parseStatusPaths("\0\0abc\0 M ok.ts")).toEqual(["ok.ts"]);
  });
});

describe("discoverFiles", () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "contextflux-files-"));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it("skips binary, generated, and ignored-directory files", async () => {
    await fs.mkdir(path.join(root, "src"), { recursive: true });
    await fs.mkdir(path.join(root, "node_modules/pkg"), { recursive: true });
    await fs.writeFile(path.join(root, "src/ok.ts"), "export const ok = true;\n");
    await fs.writeFile(path.join(root, "src/binary.bin"), Buffer.from([0, 1, 2]));
    await fs.writeFile(path.join(root, "src/bundle.min.js"), "x".repeat(50));
    await fs.writeFile(path.join(root, "node_modules/pkg/index.js"), "module.exports = 1;\n");
    const files = await discoverFiles(root, 10_000);
    expect(files.map((file) => file.path)).toEqual(["src/ok.ts"]);
  });

  it("skips files above the configured byte budget", async () => {
    await fs.writeFile(path.join(root, "big.txt"), "x".repeat(5_000));
    await fs.writeFile(path.join(root, "small.txt"), "tiny\n");
    const files = await discoverFiles(root, 1_000);
    expect(files.map((file) => file.path)).toEqual(["small.txt"]);
  });
});
