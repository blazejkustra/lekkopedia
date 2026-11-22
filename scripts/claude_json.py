import json
import re
import subprocess
import time

MODEL = "sonnet"


def run_claude(prompt, system_prompt, workdir):
    command = [
        "claude", "-p",
        "--model", MODEL,
        "--output-format", "json",
        "--system-prompt", system_prompt,
        "--tools", "",
        "--strict-mcp-config",
        "--disable-slash-commands",
        "--no-session-persistence",
    ]
    started = time.time()
    completed = subprocess.run(command, input=prompt, capture_output=True, text=True, cwd=workdir)
    if completed.returncode != 0 and not completed.stdout.strip():
        raise RuntimeError(f"claude exited {completed.returncode}: {completed.stderr[:500]}")
    response = json.loads(completed.stdout)
    return response, time.time() - started


def extract_json(text):
    text = text.strip()
    fenced = re.search(r"```(?:json)?\s*(.*?)```", text, re.DOTALL)
    if fenced:
        text = fenced.group(1).strip()
    starts = [index for index in (text.find("["), text.find("{")) if index >= 0]
    start = min(starts)
    end = max(text.rfind("]"), text.rfind("}"))
    return json.loads(text[start:end + 1])


def ask_json(prompt, system_prompt, workdir, attempts=2):
    last_error = None
    for _ in range(attempts):
        try:
            response, elapsed = run_claude(prompt, system_prompt, workdir)
            usage = response.get("usage", {})
            print(f"claude {elapsed:.0f}s in={usage.get('input_tokens')} out={usage.get('output_tokens')}", flush=True)
            return extract_json(response["result"])
        except (RuntimeError, ValueError, KeyError) as error:
            last_error = error
            print(f"claude call failed: {error}", flush=True)
    raise RuntimeError(f"claude failed twice: {last_error}")
