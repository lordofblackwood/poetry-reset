# Poetry Reset

An offline poetry notebook for collecting your own material and developing it into poems.

## Writing

Open a page for an idea, a scrap of dialogue, or a few lines. **Working notes** and **Draft** both save on this device. **Work on a line** lets you choose one of your own lines, edit it, and add it to the draft. When you replace a draft line, its earlier wording stays in your notes. **New poem** starts a separate page. Notes-only ideas are searchable in **Notebook** and included in backups and text exports.

**Writing prompt** opens beside the draft. A blank page starts with a question about the writer’s own experience. With notes or a draft, choose a line and ask to develop the idea, find the next line, or revise it. Questions use details in that line and can connect it to earlier lines. They work offline. **Another question** changes the suggestion without changing the poem.

**Finish writing** marks the poem finished. You can reopen it and keep editing. The verse guide is optional. For the original prompt library, open **Settings → Browse prompt library**.

The library includes six collections of 24 prompts: wonder, play, scene, voice, choice, and gentler starts. It offers unseen prompts before repeats, varies categories, and uses saved prompts as a modest preference signal. The invitations favor concrete situations, surprise, and open choices. They do not assume that writing more about something painful means that subject helped.

**Verse guide** now offers 190 curated guides: traditional and contemporary forms, stanza and rhyme patterns, poetic devices, and two explicitly labeled original writing patterns. Each new prompt immediately gets a suggestion; recent guides are remembered to favor variety, and gentler prompts favor lighter constraints. Tap the guide to read its explanation and practice outline, search by name or description, filter by family, or try another. **No structure** skips guidance for that piece; the next new prompt still gets a suggestion. Choices stay with their pieces through reopening and backups. All explanations work offline; optional references link to poetry publishers, archives, and form creators. Short descriptions are starting guides, with English adaptations and differing formal traditions identified where relevant.

**Build something larger** in Prompts offers 48 original connected invitations across three collections: *A town nobody has finished*, *A book of small transformations*, and *The parcel that changes hands*. Each has sixteen parts and a recurring creative thread. Start anywhere, resume an existing piece, or continue to the next unwritten invitation. The collection view counts parts containing writing, including drafts, without double-counting alternate versions. Read pieces together in collection order, filter them in Notebook, or export a whole collection as plain text. Collection membership survives backups through stable prompt IDs. The full authored list is also in [Writing collections](writing-collections.md).

**Prompts** also holds bookmarks and locally generated invitations. **Settings** holds appearance, an optional timer, installation, and backups. There is no required daily progression or countdown.

## Offline use and privacy

Open the app once online and check Settings for **Ready offline**. The full curated library, writing, notebook, bookmarks, export, and restore then work without a connection. Installation requires HTTPS or localhost; iOS Safari provides Add to Home Screen in its Share menu.

Writing lives in IndexedDB in this browser, on this device and origin. It does not sync automatically. Switching browsers, domains, or local preview ports gives a separate notebook. Use **Back up everything** to download JSON before clearing data or moving devices. **Restore backup** merges writing without overwriting existing pieces; **Export writings** produces plain text. Browser storage can be evicted, so keep a separate backup of work you value.

Earlier v3/v4 local history and all recoverable drafts are imported once. The original local-storage records remain untouched, and recovered source records are included in full backups. Concurrent tab edits preserve both versions. Updates wait until you choose **Save and update** or close all app tabs.

## Making new prompts

Choose **Prompts → Make a new prompt** for an instant, fully offline invitation. This generator combines situations and open invitations from 24 carefully authored families: 384 possible combinations across six moods. It excludes combinations already made and keeps each result in **Made for you**. This is an authored composer, not an AI inference or a shuffle of the 144 library prompts.

**Invent with local AI** is an optional extra. Preparing a model requires the first download; generation then runs on the device without an account, subscription, or API key. The interface shows preparation progress, elapsed time, streamed output, and an immediate Cancel button. Completed prompts are saved for future offline use, including when generating three for later. Model outputs are less consistent than the authored prompts, so the instant composer is the default.

- Small: Qwen 3.5 0.8B, for lower memory use and simpler results.
- Balanced: Qwen 3.5 2B, for more capable writing, with a larger download and memory requirement.

Local generation requires a compatible WebGPU browser and sufficient memory. A model runs in a separate worker so writing remains responsive. Preparation is stopped after four minutes and generation after two minutes rather than leaving an endless spinner. The first preparation downloads public model files from Hugging Face and MLC; fully cached files can be reused offline. Browser support, speed, and output quality vary. No writing is sent to these providers. **Build on my current writing** is off by default and includes only a short local excerpt if selected.

The runtime is pinned and bundled locally; see `assets/vendor/README.md`. Core app use never requires downloading it.

## Develop and verify

No application build, server database, or secret is required. Serve this directory with any static HTTP server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`. Opening the HTML directly from disk does not enable saving and offline installation reliably.

For regression checks:

```sh
npm ci
npm test
npm run prepare:offline
```

The tests cover prompt rotation, model cancellation, backup validation and additive restore, legacy recovery, save failure and tab conflicts, offline routing under a project subpath, and safe cache upgrades. Refresh the offline fingerprint after editing app files. If an older cached version is open, reload to discover the update and use **Save and update**.

## Deployment

The existing GitHub Pages workflow publishes a static artifact when `main` is updated. Pages should use **GitHub Actions** as its source. The workflow runs the regression tests, refreshes the offline fingerprint, and packages only the app files. Private recovery notes, design artifacts, tests, and development dependencies are excluded from the deployed artifact.
