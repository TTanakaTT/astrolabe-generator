// Claude Code PreToolUse hook: runs `npm run verify` (Biome, type check and
// tests) before Claude commits, pushes or opens a pull request, and blocks the
// action if anything fails. Other tool calls pass through untouched.
import { execSync } from "node:child_process";
import { stripVTControlCharacters } from "node:util";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const { tool_name: tool, tool_input: args } = JSON.parse(input);

// Every GitHub tool in the matcher publishes changes; for Bash, only commits and pushes do.
const publishes =
	tool === "Bash" ? /\bgit\s+(commit|push)\b/.test(args?.command ?? "") : true;
if (!publishes) process.exit(0);

try {
	execSync("npm run verify", {
		cwd: process.env.CLAUDE_PROJECT_DIR,
		stdio: ["ignore", "pipe", "pipe"],
		encoding: "utf8",
	});
} catch (error) {
	// Strip terminal escape codes: the output is read by Claude, not a terminal.
	const output = stripVTControlCharacters(
		`${error.stdout ?? ""}${error.stderr ?? ""}`,
	);
	process.stderr.write(
		`npm run verify failed. Fix the problems below before committing, pushing or opening a pull request.\n\n${output.slice(-6000)}`,
	);
	process.exit(2);
}
