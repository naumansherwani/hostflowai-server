export function resolveAgentRoute(slug: string) {
  switch (slug) {
    case "jimmy":
      return {
        provider: "openrouter",
        model: "hermes-3-llama-3.1-405b:free",
        fallbackModel: "qwen3-coder-480b-a35b:free"
      };

    case "sherlock":
      return {
        provider: "openrouter",
        model: "deepseek-r1",
        fallbackModel: "gpt-oss-120b:free"
      };

    case "aria":
    case "orion":
    case "rex":
    case "lyra":
    case "sage":
    case "atlas":
    case "vega":
    case "kai":
      return {
        provider: "openrouter",
        model: "gpt-oss-120b:free",
        fallbackModel: "llama-3.3-70b-instruct:free"
      };

    case "router":
      return {
        provider: "openrouter",
        model: "llama-3.3-70b-instruct:free"
      };

    default:
      return {
        provider: "openrouter",
        model: "gpt-oss-120b:free"
      };
  }
}
