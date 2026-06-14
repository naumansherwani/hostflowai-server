import { Router, type Request, type Response } from "express";
import { supabase3 } from "../integrations/supabase3/client.js";

const router = Router();

const ADVISOR_SLUGS = ["aria","orion","rex","lyra","sage","atlas","vega","kai"];
const ALL_SLUGS = ["jimmy","sherlock", ...ADVISOR_SLUGS];

// GET /api/agents/:slug/stream?prompt=...&threadId=...&projectId=...
router.get("/:slug/stream", async (req: Request, res: Response) => {
  const slug = String(req.params.slug || "").toLowerCase();
  const prompt = String(req.query.prompt || "").trim();
  const threadId = String(req.query.threadId || "");
  const projectId = String(req.query.projectId || "hostflowai");

  if (!ALL_SLUGS.includes(slug)) {
    res.status(404).json({ error: `unknown agent: ${slug}` });
    return;
  }
  if (!prompt) {
    res.status(400).json({ error: "prompt required" });
    return;
  }

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };
  const heartbeat = setInterval(() => res.write(`: ping\n\n`), 15000);
  req.on("close", () => clearInterval(heartbeat));

  try {
    // 1) Load agent + routing_config (SOURCE OF TRUTH — never hardcode)
    const { data: agent, error: agentErr } = await supabase3
      .from("agent_registry")
      .select("slug,name,kind,model_primary,model_fallback,config")
      .eq("slug", slug)
      .eq("is_enabled", true)
      .single();

    if (agentErr || !agent) {
      send("error", { message: `agent not found: ${slug}` });
      res.end();
      return;
    }

    send("start", { agent: agent.slug, name: agent.name, model: agent.model_primary });

    // 2) Build failover chain from registry
    const chain: string[] = [agent.model_primary, ...(agent.model_fallback ?? [])];

    // 3) Try each provider in order — OpenRouter → Groq → Ollama
    const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
    const GROQ_KEY = process.env.GROQ_API_KEY;
    const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";

    let fullText = "";
    let usedModel = "";
    let success = false;

    for (const model of chain) {
      try {
        const isOllama = model.startsWith("qwen3:") || model.startsWith("ollama:");
        const isGroq = model.startsWith("groq:");
        const endpoint = isOllama
          ? `${OLLAMA_URL}/api/chat`
          : isGroq
            ? "https://api.groq.com/openai/v1/chat/completions"
            : "https://openrouter.ai/api/v1/chat/completions";
        const apiKey = isOllama ? "" : isGroq ? GROQ_KEY : OPENROUTER_KEY;
        if (!isOllama && !apiKey) continue;

        const body = isOllama
          ? { model: model.replace(/^ollama:/, ""), messages: [{ role: "user", content: prompt }], stream: true }
          : { model: model.replace(/^groq:/, ""), messages: [{ role: "user", content: prompt }], stream: true };

        const resp = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
          },
          body: JSON.stringify(body),
        });

        if (!resp.ok || !resp.body) {
          send("warn", { model, status: resp.status, msg: "provider failed, trying next" });
          continue;
        }

        send("model", { model });
        usedModel = model;

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            if (isOllama) {
              try {
                const j = JSON.parse(trimmed);
                const tok = j?.message?.content ?? "";
                if (tok) { fullText += tok; send("token", { t: tok }); }
              } catch {}
            } else {
              if (!trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (payload === "[DONE]") continue;
              try {
                const j = JSON.parse(payload);
                const tok = j?.choices?.[0]?.delta?.content ?? "";
                if (tok) { fullText += tok; send("token", { t: tok }); }
              } catch {}
            }
          }
        }
        success = true;
        break;
      } catch (e: any) {
        send("warn", { model, msg: String(e?.message || e) });
      }
    }

    if (!success) {
      send("error", { message: "all providers failed" });
      res.end();
      return;
    }

    // 4) Persist to agent_thread_messages + agent_activity
    if (threadId) {
      await supabase3.from("agent_thread_messages").insert({
        thread_id: threadId,
        role: "agent",
        agent_slug: slug,
        parts: [{ type: "text", text: fullText }],
        model: usedModel,
      });
    }
    await supabase3.from("agent_activity").insert({
      agent_slug: slug,
      project_id: projectId,
      thread_id: threadId || null,
      kind: "chat",
      summary: prompt.slice(0, 200),
      payload: { model: usedModel, chars: fullText.length },
      status: "online",
    });

    send("done", { model: usedModel, chars: fullText.length });
    res.end();
  } catch (e: any) {
    send("error", { message: String(e?.message || e) });
    res.end();
  }
});

export default router;
EOF

# mount in index.ts
grep -q 'agents-stream.routes' src/index.ts || \
  sed -i '/import agentsRouter/a import agentsStreamRouter from "./routes/agents-stream.routes.js";' src/index.ts
grep -q '/api/agents".*agentsStreamRouter\|agentsStreamRouter' src/index.ts && \
  grep -q 'app.use("/api/agents", agentsStreamRouter)' src/index.ts || \
  sed -i '/app.use("\/api\/agents", agentsRouter)/a app.use("/api/agents", agentsStreamRouter);'
