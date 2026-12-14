import { spawn } from "node:child_process";

/** Run a process, collect stdout/stderr, reject with the tail of stderr on failure. */
export function run(cmd: string, args: string[], opts: { cwd?: string; onLine?: (l: string) => void; onErrLine?: (l: string) => void } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd: opts.cwd, windowsHide: true });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => {
      const s = d.toString();
      out += s;
      if (opts.onLine) s.split(/\r?\n/).filter(Boolean).forEach(opts.onLine);
    });
    p.stderr.on("data", (d) => {
      const s = d.toString();
      err += s;
      if (opts.onErrLine) s.split(/\r?\n/).filter(Boolean).forEach(opts.onErrLine);
    });
    p.on("error", reject);
    p.on("close", (code) => {
      if (code === 0) resolve(out);
      else reject(new Error(`${cmd.split(/[\\/]/).pop()} failed (${code}): ${err.slice(-1500)}`));
    });
  });
}
