/**
 * EnvoyCoder's Strata loopback. Home owns 18794, Mesh owns 18792, upstream defaults to 8080.
 * This port is ours so two products never share a GPU by attaching to each other.
 */

export const CODER_STRATA_PORT = 18795;

export const CODER_STRATA_BASE_URL = `http://127.0.0.1:${CODER_STRATA_PORT}/v1`;

/** Harness provider id. Not `openai` and not `ollama`. */
export const CODER_STRATA_PROVIDER = "strata";

/** Listeners we refuse to start beside. We never stop them and never attach. */
export const FOREIGN_STRATA_PORTS = [18794, 18792, 8080] as const;

export const OLLAMA_MODELS_URL = "http://127.0.0.1:11434/v1/models";
