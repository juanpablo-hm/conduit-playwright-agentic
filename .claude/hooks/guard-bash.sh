#!/usr/bin/env bash
# PreToolUse guard for Bash commands run by Claude Code.
# Covers cases that static permission rules can't: a bare `git push` while on
# main/master, and shell access to .env files (cat, grep, cp, ...).

cmd=$(jq -r '.tool_input.command // empty')

deny() {
  jq -n --arg r "$1" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: $r}}'
  exit 0
}

# Command start: beginning of string or after ; & | ( or whitespace
start='(^|[;&|([:space:]])'

# 1. No pushes to main/master (explicit target or current branch)
if echo "$cmd" | grep -Eq "${start}git[[:space:]]+([^;&|]*[[:space:]])?push([[:space:]]|$)"; then
  if echo "$cmd" | grep -Eq '(^|[^[:alnum:]_/-])(main|master)([^[:alnum:]_/-]|$)'; then
    deny "Blocked by project rule: pushing to main/master is not allowed. Push a feature branch and open a PR."
  fi
  branch=$(git -C "${CLAUDE_PROJECT_DIR:-.}" branch --show-current 2>/dev/null)
  if [[ "$branch" == "main" || "$branch" == "master" ]]; then
    deny "Blocked by project rule: current branch is '$branch'; pushing it is not allowed. Create a feature branch first."
  fi
fi

# 2. No git reset
if echo "$cmd" | grep -Eq "${start}git[[:space:]]+([^;&|]*[[:space:]])?reset([[:space:]]|$)"; then
  deny "Blocked by project rule: git reset is disabled. Ask the user to run it themselves if needed."
fi

# 3. No shell access to .env files (.env, .env.local, .env.production, ...)
if echo "$cmd" | grep -Eq '(^|[^[:alnum:]_])\.env(\.[[:alnum:]_.-]+)?([^[:alnum:]_.-]|$)'; then
  deny "Blocked by project rule: access to .env files is not allowed."
fi

exit 0
