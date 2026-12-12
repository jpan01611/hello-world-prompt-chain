# Prompt Chain Tool Final Turn-In — Walkthrough Script

**Target length:** about 4 minutes
**Persona:** An authorized prompt-chain creator testing a repeatable image-to-caption workflow.
**Workflow:** Check the ordered steps, run the chain on an image, and inspect how each step contributes to the result.
**Stay in character:** Speak as the creator throughout. Bracketed text is a recording cue, not narration.

## Before recording

- Open the latest working Prompt Chain Studio and sign in with an authorized account. Do not open an older deployment.
- Prepare a harmless test image and the two-step Caption generation chain: “Describe image,” followed by “Write caption.”
- Use Gemini for the run, since it completed successfully in the workflow walkthrough. If you demonstrate an unavailable provider, explain the error accurately and retry the same image and chain with a working provider.
- Use a test chain/run for edits and deletion. Do not show credentials, private data, or production secrets.
- Avoid recording the account chooser. On run details, keep run and creator IDs out of frame; focus on the image and step results.
- Keep the walkthrough in the creator’s perspective. Demonstrate what you need to do; do not call features upgrades, compare versions, or pitch the tool.
- If you discuss PM feedback, use only a real observation and describe the creator need it clarified; do not invent feedback or attribute unrelated changes to it.

## Script

### 0:00–0:35 — Persona and goal

**[Open the latest Prompt Chain Studio.]**

“I am an authorized prompt-chain creator and tester. I create and test image-to-caption workflows, and my goal is to turn a photo into a concise, funny caption while understanding how the result was made. When a caption misses, I need to know whether the image description or the writing instruction needs adjustment, rather than guessing at the whole chain.”

### 0:35–1:15 — Inspect the chain

**[Open Chain steps and show the two steps in order: Describe image, then Write caption.]**

“I’m using the Caption generation chain. The first step asks for an accurate description of the subjects, setting, and notable visual details. The second asks for a concise, funny caption based on that description. Keeping those tasks separate gives me a clear place to investigate if the final caption doesn’t fit.”

### 1:15–2:30 — Run with a photo

**[Open Chain run, upload the prepared cat image, and run it with the selected model. In the workflow walkthrough, OpenAI returned a 429 “no credits remaining” error; if that still happens, show it briefly, explain it is a provider-credit issue, switch to Gemini, and retry with the same image and chain. Do not manufacture an error if the provider now works.]**

“I’ve selected the cat image and I’m running the chain without extra context, so I can see what these two instructions produce on their own.”

**[Only if the same error appears:]** “The OpenAI attempt returned a 429 saying this workspace has no credits remaining. That means the provider couldn’t run the request; it doesn’t tell me the prompts are wrong. I’m keeping the image and chain the same, switching to Gemini, and retrying.”

**[Wait for completion. If the in-progress message appears, note that the run is underway and other save, run, and delete actions are paused until it finishes. Do not present a failed run as successful.]**

### 2:30–3:30 — Inspect the result

**[Open the completed run from Past chain runs. Show the image, each step’s prompt and output, and the final output. Keep run/creator IDs out of frame.]**

“I’m opening the completed run from the history so I can review what happened, not just rely on the final line. The first step describes the silver tabby’s wide, dark eyes and direct gaze. The second turns that into: ‘When you accidentally zoom in 300% on Zoom during your 8:10 AM Contemporary Civilization lecture.’ I can trace the joke back to the image description, and decide whether I’d adjust the visual description or the caption instruction for my next test.”

### 3:30–3:50 — Close in character

“I’ve run the same workflow on a real image and can see how each instruction contributed. That makes it easier for me to test the chain and decide what to tune next.”

## Submission check

- Keep the recording between 3 and 5 minutes and stay in the creator’s perspective. Show the working app, not slides.
- Use a test chain and test run; only delete a test run if you need to demonstrate deletion.
- Upload to YouTube as **Unlisted** or use a Loom link accessible to anyone with the link. Verify playback in an incognito window.
- Submit the latest commit-specific Vercel URL matching the version shown. Verify the PM can open it, sign in if prompted, and use the workflow while staff-only access remains enabled.

## Submission details

Complete these fields in the assignment submission:

- **Video link (YouTube Unlisted or Loom):** [paste the published video link]
- **Latest commit-specific Vercel URL shown in the video:** [paste the matching deployment URL]
- **User persona:** An authorized prompt-chain creator and tester who runs image-to-caption workflows and inspects each step to decide what to tune.
