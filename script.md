# Prompt Chain Tool Final Turn-In — Walkthrough Script

**Target length:** about 4 minutes
**Persona:** An authorized prompt-chain creator testing a repeatable image-to-caption workflow.
**Workflow:** Check the ordered steps, run the chain on an image, and inspect how each step contributes to the result.
**Stay in character:** Speak as the creator throughout. Bracketed text is a recording cue, not narration.

## Before recording

- Open the latest working Prompt Chain Studio and sign in with an authorized account. Do not open an older deployment.
- Prepare a harmless test image and the two-step Caption generation chain: “Describe image,” followed by “Write caption.”
- Confirm Gemini can run a test before recording, then select Gemini for the recorded run. The workflow reference showed that OpenAI had no credits; do not start with OpenAI or present a failed run as successful.
- Read the description and caption from the run you actually show. Step outputs can differ from run to run, so do not memorize or promise a particular result.
- Use a test chain/run for edits and deletion. Do not show credentials, private data, or production secrets.
- Avoid recording the account chooser. On run details, keep run and creator IDs out of frame; focus on the image and step results.
- Keep the walkthrough in the creator’s perspective. Demonstrate what you need to do; do not call features upgrades, compare versions, or pitch the tool.
- If you discuss PM feedback, use only a real observation and describe the creator need it clarified; do not invent feedback or attribute unrelated changes to it.

## Script

### 0:00–0:35 — Persona and goal

**[Open the latest Prompt Chain Studio.]**

“I am an authorized prompt-chain creator and tester. I create and test image-to-caption workflows, and my goal is to turn a photo into a concise, funny caption while understanding how the result was made. When a caption misses, I need to know whether the image description or the writing instruction needs adjustment, rather than guessing at the whole chain.”

### 0:35–1:15 — Find and inspect the chain

**[Open Prompt chains. Click the Caption generation chain name to open Chain steps. Show the general Chain steps heading, then the two steps in order: Describe image, then Write caption.]**

“I’m choosing the Caption generation chain from the list. The steps view is general, so I can filter across chains; for this test, I’ve narrowed it to the chain I want. Its first step asks for an accurate description of the subjects, setting, and notable visual details. The second asks for a concise, funny caption based on that description. Keeping those tasks separate gives me a clear place to investigate if the final caption doesn’t fit.”

### 1:15–2:30 — Select a chain and run it

**[Open Chain runs. In the Prompt chain selector, choose Caption generation; select Gemini, upload the prepared cat image, leave optional context blank, and run the chain. Wait for this run to complete successfully before moving on.]**

“This page doesn’t assume a particular chain. I’m selecting Caption generation, choosing Gemini, and uploading the cat image. I’m leaving the optional context blank, so this run shows what the two instructions produce from the image alone. I’ll wait for it to finish before reviewing the results.”

**[Wait for completion. If the in-progress message appears, note that the run is underway and other save, run, and delete actions are paused until it finishes. Do not present a failed run as successful.]**

### 2:30–3:30 — Inspect the result

**[In Past chain runs, filter by Caption generation and open the run just created. Show its image and each step’s prompt and output. Read short excerpts directly from this run, then show its final output. Keep run/creator IDs out of frame.]**

“I’m opening the run I just completed so I can review what happened, not just rely on the final line. For this run, the image-description step says **[read a short, accurate excerpt from the displayed output]**. The caption step produced **[read the caption shown on screen]**. These are this run’s results; another run may word either output differently, even with the same image and prompts. Seeing both steps helps me decide whether I’d adjust the image-description instruction or the caption instruction for my next test.”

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
