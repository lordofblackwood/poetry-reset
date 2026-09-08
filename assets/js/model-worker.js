let engine;
let busy = false;

self.onmessage = async ({ data }) => {
  const { type, request } = data;
  const send = (type, payload = {}) => self.postMessage({ type, request, ...payload });
  if (busy) { send("error", { message: "The model is already working." }); return; }
  busy = true;
  try {
    if (type === "load") {
      if (!self.navigator.gpu) throw new Error("This browser does not support local generation. The entire prompt library still works offline.");
      const adapter = await self.navigator.gpu.requestAdapter();
      if (!adapter) throw new Error("A compatible graphics device is unavailable. Your notebook and library remain ready.");
      const precision = adapter.features.has("shader-f16") ? "q4f16_1" : "q4f32_1";
      const family = data.choice === "balanced" ? "Qwen3.5-2B" : "Qwen3.5-0.8B";
      const modelId = `${family}-${precision}-MLC`;
      send("load-progress", { progress: null, detail: "Opening the local generation engine…" });
      const { CreateMLCEngine } = await import("../vendor/webllm-0.2.85.js");
      engine = await CreateMLCEngine(modelId, {
        logLevel: "ERROR",
        initProgressCallback: report => {
          const received = report.text.match(/([\d.]+)MB fetched/);
          const detail = received ? `Downloading model · ${received[1]} MB received` :
            /load.*GPU|shader|compil/i.test(report.text) ? 'Preparing the model for this device…' : 'Loading model files. Previously downloaded files are reused.';
          send("load-progress", { progress: report.progress, detail });
        },
      }, { context_window_size: 2048 });
      send("ready", { modelId });
    } else if (type === "generate") {
      if (!engine) throw new Error("Prepare the model first.");
      await engine.resetChat();
      let text = "";
      let usage;
      const chunks = await engine.chat.completions.create({ messages: data.messages,
        temperature: .85, top_p: .92, max_tokens: 128, repetition_penalty: 1.08,
        stream: true, stream_options: { include_usage: true },
        extra_body: { enable_thinking: false } });
      for await (const chunk of chunks) {
        text += chunk.choices[0]?.delta.content || "";
        if (chunk.usage) usage = chunk.usage;
        send("chunk", { text: text.replace(/<think>[\s\S]*?(?:<\/think>|$)/g, '').trimStart() });
      }
      send("done", { text, usage });
    }
  } catch (error) {
    send("error", { message: error?.message?.slice(0, 300) || "Local generation could not finish. Try a library prompt." });
  } finally { busy = false; }
};
