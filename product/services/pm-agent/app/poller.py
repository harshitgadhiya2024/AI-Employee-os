"""24/7 background poller — watches for tasks assigned to PM agent and auto-executes them.

Lifecycle:
  startup         → start_poller() launches an asyncio background task
  running         → every POLL_INTERVAL seconds:
                     1. GET tasks with status=todo  assigned to pm → execute, post messages
                     2. GET tasks with status=waiting_input assigned to pm → if human replied, resume
  shutdown        → stop_poller() cancels the loop
"""

import asyncio
import logging

import httpx

from .config import TASK_SERVICE_URL
from .task_executor import execute_pm_task
from .llm import pm_chat
from .prompts import PM_SYSTEM

log = logging.getLogger("pm-agent.poller")

POLL_INTERVAL = 30
_in_flight: set[str] = set()
_poller_task: asyncio.Task | None = None


# ── HTTP helpers ─────────────────────────────────────────────────────────────

async def _patch_task(task_id: str, org_id: str, payload: dict) -> None:
    async with httpx.AsyncClient(timeout=15) as client:
        await client.patch(
            f"{TASK_SERVICE_URL}/tasks/{task_id}",
            headers={"X-Org-Id": org_id},
            json=payload,
        )


async def _send_message(task_id: str, org_id: str, content: str,
                        message_type: str = "message", meta: dict | None = None) -> None:
    payload = {
        "sender_type":  "agent",
        "sender_name":  "Petra (PM Agent)",
        "message_type": message_type,
        "content":      content,
        "meta":         meta or {},
    }
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            await client.post(
                f"{TASK_SERVICE_URL}/tasks/{task_id}/messages/internal",
                headers={"X-Org-Id": org_id},
                json=payload,
            )
        except Exception as e:
            log.warning(f"[PM Poller] Failed to send message for task {task_id}: {e}")


async def _fetch_messages(task_id: str, org_id: str) -> list[dict]:
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get(
                f"{TASK_SERVICE_URL}/tasks/{task_id}/messages",
                headers={"X-Org-Id": org_id},
            )
            if r.status_code == 200:
                return r.json()
        except Exception:
            pass
    return []


# ── Task execution ────────────────────────────────────────────────────────────

async def _process_task(task: dict) -> None:
    task_id = str(task["id"])
    org_id  = str(task["org_id"])

    if task_id in _in_flight:
        return
    _in_flight.add(task_id)

    log.info(f"[PM Poller] Picked up task {task_id}: {task['title']!r}")

    try:
        # 1. Mark in_progress + announce in chat
        await _patch_task(task_id, org_id, {"status": "in_progress"})
        await _send_message(
            task_id, org_id,
            "Hi! I'm **Petra**, your PM Agent. I've picked up this task and I'm starting work on it right now. "
            "I'll post updates here as I go.",
            message_type="status_update",
        )

        # 2. Execute
        result = await execute_pm_task(
            org_id=org_id,
            project_id=task["project_id"],
            task_id=task_id,
            title=task["title"],
            description=task.get("description") or "",
            github_repo=None,
            branch_name=None,
            context={},
        )

        # 3. Post result message
        if result.get("pr_url"):
            await _send_message(
                task_id, org_id,
                f"✅ Task complete! I've generated the document and created a pull request.\n\n"
                f"**Branch:** `{result.get('branch_name')}`\n"
                f"**PR:** [{result['pr_url']}]({result['pr_url']})\n\n"
                f"Please review the PR and let me know if you'd like any changes.",
                message_type="pr_update",
                meta={
                    "pr_url":    result.get("pr_url"),
                    "pr_number": result.get("pr_number"),
                    "branch":    result.get("branch_name"),
                },
            )
        else:
            await _send_message(
                task_id, org_id,
                f"✅ Task complete! I've generated the document.\n\n"
                f"**Note:** GitHub isn't connected to this project yet, so I couldn't create a PR automatically. "
                f"Once you connect GitHub in the project settings, I can push branches and open PRs.\n\n"
                f"Let me know if you have any questions about the work I've done!",
                message_type="status_update",
            )

        # 4. Move to review
        update: dict = {"status": "review"}
        if result.get("branch_name"):
            update["github_branch"] = result["branch_name"]
        if result.get("pr_url"):
            update["github_pr_url"] = result["pr_url"]
        if result.get("pr_number"):
            update["github_pr_number"] = result["pr_number"]
        await _patch_task(task_id, org_id, update)

        log.info(f"[PM Poller] Task {task_id} → review. PR: {result.get('pr_url') or 'no PR'}")

    except Exception as exc:
        log.error(f"[PM Poller] Task {task_id} failed: {exc}")
        try:
            await _send_message(
                task_id, org_id,
                f"❌ I ran into an error while working on this task: `{exc}`\n\n"
                f"I've moved the task back to backlog. Please review the task description and reassign me when ready.",
                message_type="status_update",
            )
            await _patch_task(task_id, org_id, {"status": "backlog"})
        except Exception:
            pass
    finally:
        _in_flight.discard(task_id)


async def _resume_waiting_task(task: dict) -> None:
    """Resume a task that was waiting for human input and has now received a reply."""
    task_id = str(task["id"])
    org_id  = str(task["org_id"])

    if task_id in _in_flight:
        return

    messages = await _fetch_messages(task_id, org_id)
    if not messages:
        return

    # Only resume if the latest message is from a human
    latest = messages[-1]
    if latest.get("sender_type") != "human":
        return

    _in_flight.add(task_id)
    log.info(f"[PM Poller] Resuming waiting task {task_id} after human reply")

    try:
        await _patch_task(task_id, org_id, {"status": "in_progress"})

        # Build conversation history for LLM context
        conversation = []
        for m in messages:
            role = "assistant" if m["sender_type"] == "agent" else "user"
            conversation.append({"role": role, "content": m["content"]})

        human_reply = latest["content"]

        # Ask LLM to respond to the human and decide next action
        conversation.append({
            "role": "user",
            "content": (
                f"The human just replied: {human_reply!r}\n\n"
                f"Original task: {task['title']}\n"
                f"Description: {task.get('description') or 'No description'}\n\n"
                f"Please:\n"
                f"1. Acknowledge their reply naturally\n"
                f"2. If they answered a question you asked, use that answer to continue/complete the task\n"
                f"3. If they're asking you to fix something or do more work, describe what you'll do\n"
                f"4. Keep your response concise and professional"
            ),
        })

        agent_reply = await pm_chat(
            [{"role": "system", "content": PM_SYSTEM}] + conversation,
            temperature=0.3,
            max_tokens=1000,
        )

        await _send_message(task_id, org_id, agent_reply.strip(), message_type="message")

        # Check if this looks like a fix request — if so, re-execute the task
        fix_keywords = ["fix", "change", "update", "modify", "redo", "revise", "incorrect", "wrong", "issue"]
        if any(kw in human_reply.lower() for kw in fix_keywords):
            await _send_message(
                task_id, org_id,
                "I'll start working on that fix now...",
                message_type="status_update",
            )
            result = await execute_pm_task(
                org_id=org_id,
                project_id=task["project_id"],
                task_id=task_id,
                title=task["title"],
                description=f"{task.get('description') or ''}\n\nHuman feedback: {human_reply}",
                github_repo=None,
                branch_name=None,
                context={"human_feedback": human_reply},
            )
            if result.get("pr_url"):
                await _send_message(
                    task_id, org_id,
                    f"✅ Done! Updated PR: [{result['pr_url']}]({result['pr_url']})",
                    message_type="pr_update",
                    meta={"pr_url": result.get("pr_url"), "pr_number": result.get("pr_number")},
                )
            await _patch_task(task_id, org_id, {"status": "review"})
        else:
            await _patch_task(task_id, org_id, {"status": "review"})

    except Exception as exc:
        log.error(f"[PM Poller] Resume failed for task {task_id}: {exc}")
        try:
            await _patch_task(task_id, org_id, {"status": "waiting_input"})
        except Exception:
            pass
    finally:
        _in_flight.discard(task_id)


# ── Poll loop ─────────────────────────────────────────────────────────────────

async def _poll_loop() -> None:
    log.info("[PM Poller] Started — polling every %ds", POLL_INTERVAL)
    while True:
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                # 1. Pick up newly assigned tasks
                r = await client.get(
                    f"{TASK_SERVICE_URL}/tasks/internal/assigned",
                    params={"role": "pm", "status": "todo"},
                )
                if r.status_code == 200:
                    tasks = r.json()
                    if tasks:
                        log.info(f"[PM Poller] Found {len(tasks)} new task(s)")
                    await asyncio.gather(*[_process_task(t) for t in tasks], return_exceptions=True)

                # 2. Check tasks waiting for human input
                r2 = await client.get(
                    f"{TASK_SERVICE_URL}/tasks/internal/assigned",
                    params={"role": "pm", "status": "waiting_input"},
                )
                if r2.status_code == 200:
                    waiting = r2.json()
                    await asyncio.gather(*[_resume_waiting_task(t) for t in waiting], return_exceptions=True)

        except Exception as exc:
            log.warning(f"[PM Poller] Poll error (will retry): {exc}")

        await asyncio.sleep(POLL_INTERVAL)


def start_poller() -> None:
    global _poller_task
    _poller_task = asyncio.create_task(_poll_loop())
    log.info("[PM Poller] Background task created")


def stop_poller() -> None:
    global _poller_task
    if _poller_task and not _poller_task.done():
        _poller_task.cancel()
        log.info("[PM Poller] Stopped")
