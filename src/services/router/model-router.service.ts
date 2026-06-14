export const AGENT_ROUTING = {
  jimmy: {
    primaryProvider: "openrouter",

    reasoningModel: "hermes-3-llama-3.1-405b:free",
    codingModel: "qwen3-coder-480b-a35b:free",
    fallbackCodingModel: "qwen3-next-80b-a3b-instruct:free",

    secondaryProvider: "groq",
    secondaryRole: "speed_acceleration",

    tertiaryProvider: "ollama",
    tertiaryModel: "qwen3:8b"
  },

  sherlock: {
    primaryProvider: "openrouter",

    infrastructureModel: "deepseek-r1",
    investigationModel: "hermes-3-llama-3.1-405b:free",
    verificationModel: "gpt-oss-120b:free",

    secondaryProvider: "groq",
    secondaryRole: "speed_acceleration",

    tertiaryProvider: "ollama",
    tertiaryModel: "qwen3:8b"
  },

  advisors: {
    primaryProvider: "openrouter",

    primaryModel: "gpt-oss-120b:free",
    secondaryModel: "llama-3.3-70b-instruct:free",

    secondaryProvider: "groq",
    secondaryRole: "speed_acceleration",

    tertiaryProvider: "ollama",
    tertiaryModel: "qwen3:4b"
  },

  router: {
    primaryProvider: "openrouter",

    routingModel: "llama-3.3-70b-instruct:free",

    secondaryProvider: "groq",
    secondaryRole: "speed_acceleration"
  }
};
