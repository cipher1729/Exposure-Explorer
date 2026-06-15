const { spawn } = require("child_process");

const PORT = parseInt(process.env.PORT || "3000", 10);
const EXPO_PORT = PORT + 1;

process.env.EXPO_INTERNAL_PORT = String(EXPO_PORT);

const proxy = spawn("node", ["server/dev-proxy.mjs"], {
  stdio: "inherit",
  env: { ...process.env },
  cwd: process.cwd(),
});

const expo = spawn(
  "pnpm",
  ["exec", "expo", "start", "--localhost", "--port", String(EXPO_PORT)],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      EXPO_PACKAGER_PROXY_URL: `https://${process.env.REPLIT_EXPO_DEV_DOMAIN}`,
      EXPO_PUBLIC_DOMAIN: process.env.REPLIT_DEV_DOMAIN,
      EXPO_PUBLIC_REPL_ID: process.env.REPL_ID,
      REACT_NATIVE_PACKAGER_HOSTNAME: process.env.REPLIT_DEV_DOMAIN,
    },
    cwd: process.cwd(),
  }
);

function cleanup(code) {
  proxy.kill("SIGTERM");
  expo.kill("SIGTERM");
  process.exit(code || 0);
}

process.on("SIGTERM", () => cleanup(0));
process.on("SIGINT", () => cleanup(0));
expo.on("exit", (code) => cleanup(code || 0));
proxy.on("exit", (code) => {
  if (code) cleanup(code);
});
