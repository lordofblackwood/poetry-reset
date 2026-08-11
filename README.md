# Poetry Reset

Poetry Reset is a private, local-first writing practice that turns difficult moments into short, concrete language. It combines one-to-three-minute prompts, grounding exercises, a 260-day progression, local writing history, and an optional in-browser language model.

**Live app:** [lordofblackwood.github.io/poetry-reset](https://lordofblackwood.github.io/poetry-reset/)

## Use the app

1. Choose a mood or use one of the Rescue controls.
2. Write for one, two, or three minutes.
3. Save a draft or complete the session to record your progress.
4. Export your data periodically if you want a portable backup.

The app can be installed from a supporting browser for a focused, app-like experience. Built-in prompts work without downloading a model.

## Privacy

Drafts, progress, settings, and writing history are stored in the browser on the current device. Clearing browser storage removes that local data, so export a backup first if you want to keep it.

The optional local-model feature downloads a pinned WebLLM browser module and public model files. Prompt generation then runs in the browser; no account or API key is required.

## Run locally

Serve the repository with any static HTTP server rather than opening `index.html` directly. For example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Localhost is a secure browser context, so service-worker and installability behavior can be tested there.

## Deployment

The site is deployed as a static GitHub Pages artifact by [the Pages workflow](.github/workflows/deploy.yml) whenever `main` is updated. The repository needs **Settings → Pages → Source** set to **GitHub Actions** once; no server, database, or build-time secret is required.
