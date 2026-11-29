#!/usr/bin/env bash
# PreToolUse hook on Edit|Write (see CLAUDE.md).
# Blocks edits to frontend files until the modern-web-guidance skill has been
# invoked in this session, so changes follow current web platform guidance.

input=$(cat)
transcript=$(jq -r '.transcript_path // ""' <<<"$input")
file=$(jq -r '.tool_input.file_path // ""' <<<"$input")

case "$file" in
  */src/*.css|*/src/*.njk|*/src/*.html|*/src/js/*.js) ;;
  *) exit 0 ;;
esac

# Allow the edit if any Skill call in this session loaded modern-web-guidance.
if [ -f "$transcript" ] && jq -e -n '[inputs | select(.type=="assistant")
    | .message.content[]? | select(type=="object" and .type=="tool_use")
    | (.name + " " + (.input.skill // ""))] | any(test("modern-web-guidance"))' \
    "$transcript" >/dev/null 2>&1; then
  exit 0
fi

echo "Before editing $file, invoke the modern-web-guidance skill and check current guidance for this change." >&2
exit 2
