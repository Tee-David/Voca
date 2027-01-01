// The sign-in routes must take text and nothing else. The database is a stand-in that records what it was asked.
import { createRequire } from "node:module";
const require = createRequire(new URL("../../package.json", import.meta.url));
const ts = require("typescript");
const fs = require("node:fs");

const src = (path) => fs.readFileSync(new URL(`../../src/${path}`, import.meta.url), "utf8");

/** Loads a file with its imports taken from `stubs`. */
async function load(path, stubs = {}) {
  globalThis.__stubs = stubs;
  const source = src(path)
    .replace(/^import type .*$/gm, "")
    .replace(/^import \{([^}]+)\} from "[^"]+";$/gm, "const {$1} = globalThis.__stubs;")
    .replace(/^import (\w+) from "[^"]+";$/gm, "const $1 = globalThis.__stubs.$1;");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
}

let failures = 0;
let checks = 0;
const check = (cond, label) => { checks++; if (!cond) { console.log(`FAIL ${label}`); failures++; } };

const { asText } = await load("lib/text.ts");
check(asText("abc") === "abc", "text stays as it is");
const notText = [undefined, null, "", 0, 42, true, [], ["a"], {}, { not: "x" }, { startsWith: "a" }, "x".repeat(2000)];
for (const value of notText) check(asText(value) === null, `not text: ${JSON.stringify(value)?.slice(0, 40)}`);

// --- the two routes, with everything around them replaced ---
const asked = [];
const record = (name, answer) => (query) => { asked.push([name, query]); return Promise.resolve(answer); };
const stubs = {
  asText,
  NextResponse: { json: (body, init) => ({ status: init?.status ?? 200, body }) },
  bcrypt: { hash: async () => "hashed", compare: async () => false },
  encode: async () => "token",
  MOBILE_JWT_SALT: "salt",
  clientIp: () => "127.0.0.1",
  enforce: () => null,
  db: {
    passwordResetToken: {
      findFirst: record("find token", { id: "t1", userId: "u1" }),
      update: record("use token", {}),
    },
    user: { update: record("set password", {}), findUnique: record("find user", null) },
  },
};
process.env.NEXTAUTH_SECRET = "made-up";
const reset = await load("app/api/auth/reset-password/route.ts", stubs);
const login = await load("app/api/auth/mobile-login/route.ts", stubs);
const send = (route, body) =>
  route.POST(new Request("http://localhost/", { method: "POST", body: JSON.stringify(body) }));

for (const value of [{ not: "x" }, { startsWith: "" }, { contains: "a" }, ["a"], true]) {
  const shown = JSON.stringify(value);
  const a = await send(reset, { token: value, password: "a-new-password" });
  check(a.status === 400, `reset refuses the token ${shown}`);
  const b = await send(login, { email: value, password: "password" });
  check(b.status === 400, `sign-in refuses the email ${shown}`);
}
check(asked.length === 0, "nothing refused reaches the database");

const good = await send(reset, { token: "real-token", password: "a-new-password" });
check(good.status === 200, "a real reset link still works");
check(asked[0]?.[1]?.where?.token === "real-token", "the token is looked up as it is");
check((await send(reset, null)).status === 400, "an empty message is refused, not a crash");

console.log(failures === 0 ? `PASS  ${checks} assertions` : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
