const fs = require("node:fs");
const path = require("node:path");

// Reverse the order of a file's lines, byte for byte. Only LF (0x0A) ends a
// line; every other byte (CR, BOM, NUL, ...) stays inside its line. A final
// LF ends the last line rather than starting an extra empty one, and a last
// line without an LF still gets one in the output. Empty input, empty output.
function reversed(buf) {
  const n = buf.length;
  if (n === 0) return buf;
  // Start offset of every line: 0, and one past each LF that is not the
  // file's last byte (a trailing LF ends the last line, it does not start
  // another).
  let cap = 1024;
  let starts = new Int32Array(cap);
  let count = 0;
  starts[count++] = 0;
  for (let i = 0; i < n; i++) {
    if (buf[i] === 10 && i + 1 < n) {
      if (count === cap) {
        const grown = new Int32Array(cap * 2);
        grown.set(starts);
        starts = grown;
        cap *= 2;
      }
      starts[count++] = i + 1;
    }
  }
  const out = Buffer.allocUnsafe(buf[n - 1] === 10 ? n : n + 1);
  let pos = 0;
  for (let i = count - 1; i >= 0; i--) {
    const from = starts[i];
    // Middle lines end just before their LF; the last line ends at n,
    // minus its LF when the file has one there.
    const to =
      i + 1 < count ? starts[i + 1] - 1 : buf[n - 1] === 10 ? n - 1 : n;
    buf.copy(out, pos, from, to);
    pos += to - from;
    out[pos++] = 10;
  }
  return out;
}

const arg = process.argv[2];
if (arg) {
  process.stdout.write(reversed(fs.readFileSync(arg)));
} else {
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const name = fs.readdirSync(inDir).find((entry) => entry.endsWith(".in"));
  const id = name.slice(0, -3);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, id + ".out"),
    reversed(fs.readFileSync(path.join(inDir, name)))
  );
}
