# Prompt Chain Tool App Final Turn-In — Walkthrough Script

**Target length:** about 4 minutes  
**Persona:** An authorized prompt-chain creator testing a repeatable image-to-caption workflow before handing it to the content team.  
**Upgrade to show:** Ordered, editable chain steps; running the chain on an image; reviewing saved per-step results and run history.  
**Stay in character:** Speak as the chain creator throughout. The bracketed text is a recording cue, not narration.

## Before recording

- Sign into the working Vercel tool with an authorized superadmin test account. Confirm chain editing, image upload, and the selected LLM work before recording.
- Use a harmless demo image. Prepare a small test chain with two steps, or create one on camera: describe only visible details, then write one short caption grounded in that description.
- Have an earlier commit-specific deployment and the latest URL ready if both are available. Use the same image and comparable prompts for the before/after.
- Use the PM feedback below as a paraphrase, not a direct quote. Demonstrate the matching missing-image validation and run-delete behavior in the latest app.
- Do not show credentials, API keys, or private user data. Keep staff-only access controls enabled.

## Script

### 0:00–0:35 — Persona and problem

**[Open the latest Prompt Chain Studio.]**

“Hi, I’m testing prompt chains for our content workflow. I want to turn an image into a useful caption through repeatable steps, and I need to know why the final result came out the way it did. If all I can see is one final answer, it’s hard to tell whether the image description or the writing instruction needs work.”

### 0:35–1:05 — Before: earlier workflow

**[Open the older commit-specific deployment if available. Run or inspect the same test chain/image there. Show what result detail was or was not available; don’t claim a limitation unless it’s visible.]**

“I’m checking the earlier version with the same test: a campus study photo, first describe what’s visible, then make a concise caption. In this version, I [describe the real difference you can see—for example, how much of the step-by-step output is available to inspect].”

### 1:05–2:35 — Latest version: configure, run, inspect

**[Return to the latest deployment. Select or create a test chain. Show the ordered steps; edit or add a step if useful, and reorder steps if that is part of the demonstrated upgrade.]**

“In the current studio, I can see the chain and the order of its instructions. I’m using two steps: first, describe the subjects and setting without guessing; second, write one short caption using that description. I can edit the wording and arrange the steps before I test them.”

**[Open the Run panel. Upload the prepared image, choose the configured LLM, provide short context, and run. Wait for completion.]**

“Now I’m running the same image through the chain. I’m adding just enough context to guide the joke, while asking the first step to stay grounded in what’s actually visible.”

**[Open the saved run detail. Read both step outputs, then the final output. Return to run history if time allows.]**

“Here I can review each step’s instruction and output, not just the final caption. The description is **[briefly point to an actual visible detail]**; the final caption is **[read a short excerpt from the generated result]**. If something feels off, I know which instruction I’d adjust. The saved run also gives me a way to revisit and compare tests.”

### 2:35–3:10 — Concrete before/after

**[Show the earlier result and latest per-step results with the same image/prompt, if available.]**

“The practical difference is that, before, I **[state what the earlier version actually showed]**. Now, on the same input, I can inspect **[specific step-level detail visible in the current version]**. That turns prompt tuning from guesswork into a test I can repeat.”

### 3:10–3:45 — PM feedback and iteration

**[Open the Run panel without selecting a picture or image URL and show the red inline prompt. Then use a safe test run to demonstrate the confirmation and return path after deletion.]**

“My PM’s feedback was that the chain should guide me through missing inputs and keep me in context after an action. If I try to run without a picture, the page now prompts me in red to upload one or enter an image URL, rather than failing the whole page. If a model is out of credit, I can switch LLMs and retry with the same picture still selected. Deleting a run asks me to confirm, then returns me to that same chain’s run list instead of the workspace home. The active action shows its progress, other submissions pause until it finishes, and failures stay inline so I can recover without losing my place.”

### 3:45–4:00 — Close in character

“I’ve tested the chain on a real example, found where the output comes from, and saved the run so I can compare my next prompt change. I’m ready to tune the next iteration.”

## Submission check

- Keep the recording between 3 and 5 minutes and stay in the chain creator’s perspective throughout.
- Upload to YouTube as **Unlisted** or use a Loom link accessible to anyone with the link. Verify the video in a signed-out/incognito window.
- Submit the latest commit-specific Vercel URL shown in the recording. Verify the deployment is reachable without Vercel protection while the tool’s own staff-only authorization remains enabled.
