import { execSync } from "node:child_process";

const env = {
  ...process.env,
  DATABASE_URL: process.env.DATABASE_URL || "file:./dev.db",
};

function run(cmd) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
}

run("npx prisma generate");
if (env.DATABASE_URL.startsWith("file:")) {
  run("npx prisma db push");
  run("npx tsx prisma/seed.ts");
}
run("npx next build");
