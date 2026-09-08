# Optional local generation runtime

`webllm-0.2.85.js` is a self-contained browser ESM bundle of the published `@mlc-ai/web-llm@0.2.85` package. It is only fetched when someone chooses to prepare a model. The app service worker caches it for later offline use; WebLLM caches model weights, tokenizers, configuration and WASM separately.

The runtime was bundled with `esbuild@0.25.12`:

```sh
npm install --prefix /tmp/poetry-reset-vendor --ignore-scripts @mlc-ai/web-llm@0.2.85 esbuild@0.25.12
/tmp/poetry-reset-vendor/node_modules/.bin/esbuild /tmp/poetry-reset-vendor/node_modules/@mlc-ai/web-llm/lib/index.js --bundle --minify --format=esm --platform=browser --outfile=assets/vendor/webllm-0.2.85.js --legal-comments=eof
```

The WebLLM and loglevel licenses accompany the bundle. Bundled upstream license notices are retained at the end of the JavaScript file. Updating the runtime requires changing its pinned filename in the worker and service worker and rerunning `npm run prepare:offline`.

Upstream: https://github.com/mlc-ai/web-llm · https://www.npmjs.com/package/@mlc-ai/web-llm/v/0.2.85
