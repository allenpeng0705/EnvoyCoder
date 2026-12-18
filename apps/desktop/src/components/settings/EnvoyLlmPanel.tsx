/**
 * Settings → LLM — Envoy Harness only.
 *
 * Local is Ollama or the coding model this app can run (Strata). Cloud keeps the base URL,
 * model string, and write-only API key. Other agents never reach this page.
 */

import type { JSX, FormEvent } from "react";

import { useEffect, useState } from "react";

import { useI18n } from "../../i18n/context.js";
import { localize } from "../../i18n/notice.js";
import type { MessageKey } from "../../i18n/messages/en.js";
import type { AgentActions, LocalEngineStatus, StrataErrorKind } from "../../state/agent-actions.js";
import { showShellToast } from "../../state/shell-toast.js";

type LocalChoice = "ollama" | "strata" | "cloud";

function modelField(provider: string | undefined, model: string | undefined): string {
  if (model === undefined || model === "") return "";
  if (provider === undefined || provider === "" || provider === "openai") return model;
  return `${provider}/${model}`;
}

function choiceFor(provider: string | undefined): LocalChoice {
  if (provider === "ollama") return "ollama";
  if (provider === "strata") return "strata";
  return "cloud";
}

const WORKING = new Set(["installing", "downloading", "starting", "stopping"]);

const CHOICE_KEY: Record<LocalChoice, MessageKey> = {
  ollama: "settings.agents.envoyLlm.local.ollama",
  strata: "settings.agents.envoyLlm.local.strata",
  cloud: "settings.agents.envoyLlm.local.cloud",
};

const FIT_KEY: Record<"fits" | "tight" | "does-not-fit", MessageKey> = {
  fits: "settings.agents.envoyLlm.fit.fits",
  tight: "settings.agents.envoyLlm.fit.tight",
  "does-not-fit": "settings.agents.envoyLlm.fit.no",
};

const FAMILY_KEY: Record<string, MessageKey> = {
  "inkling-2-mini": "settings.agents.envoyLlm.family.inkling",
  "qwen3.8-flash-next": "settings.agents.envoyLlm.family.qwen",
  "qwen3.8-flash-next-coder": "settings.agents.envoyLlm.family.coder",
  "hy4-flash": "settings.agents.envoyLlm.family.hy4",
  "qwen3.6-35b-a3b": "settings.agents.envoyLlm.family.qwen36",
};

function errorKey(kind: StrataErrorKind | undefined): MessageKey {
  switch (kind) {
    case "no-engine":
    case "does-not-fit":
      return "settings.agents.envoyLlm.strata.tooBig";
    case "disk-full":
      return "settings.agents.envoyLlm.strata.disk";
    case "borrowed":
      return "settings.agents.envoyLlm.strata.borrowed";
    case "pack-missing":
      return "settings.agents.envoyLlm.strata.packMissing";
    case "busy":
      return "settings.agents.envoyLlm.strata.working";
    default:
      return "settings.agents.envoyLlm.strata.failed";
  }
}

export function LlmSection(props: { agents: AgentActions }): JSX.Element {
  return <EnvoyLlmPanel agents={props.agents} />;
}

export function EnvoyLlmPanel(props: { agents: AgentActions }): JSX.Element {
  const { t } = useI18n();
  const [choice, setChoice] = useState<LocalChoice>("cloud");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiKeySet, setApiKeySet] = useState(false);
  const [clearKey, setClearKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const [suggestions, setSuggestions] = useState<
    readonly { id: string; provider: string; model: string; label: string }[]
  >([]);
  const [engine, setEngine] = useState<LocalEngineStatus | undefined>(undefined);
  const [familyId, setFamilyId] = useState("qwen3.8-flash-next-coder");
  const [deletePacks, setDeletePacks] = useState(false);
  const listId = "envoy-llm-model-suggestions";

  useEffect(() => {
    let cancelled = false;
    void props.agents.getEnvoyLlm().then((result) => {
      if (cancelled || !result.ok) {
        if (!cancelled && result.ok === false) setNotice(localize(t, result) ?? result.message);
        return;
      }
      setChoice(choiceFor(result.provider));
      setModel(modelField(result.provider, result.model));
      setBaseUrl(result.baseUrl ?? "");
      setApiKeySet(result.apiKeySet);
      setSuggestions(result.options);
    });
    return () => {
      cancelled = true;
    };
  }, [props.agents, t]);

  useEffect(() => {
    let cancelled = false;
    const load = (): void => {
      void props.agents.getLocalEngine().then((result) => {
        if (cancelled || !result.ok) return;
        setEngine(result.engine);
        setFamilyId((current) => {
          const selected = result.engine.strata.catalog.find((row) => row.id === current);
          const fallback = result.engine.strata.catalog.find((row) => row.fit !== "does-not-fit");
          if ((selected === undefined || selected.fit === "does-not-fit") && fallback !== undefined) return fallback.id;
          return current;
        });
      });
    };
    load();
    const timer = setInterval(load, WORKING.has(engine?.strata.phase ?? "") ? 2000 : 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [props.agents, engine?.strata.phase]);

  const working = WORKING.has(engine?.strata.phase ?? "");
  const strata = engine?.strata;
  const selected = strata?.catalog.find((row) => row.id === familyId);

  const finish = (
    result: { ok: true; engine: LocalEngineStatus } | { ok: false; message: string },
    okKey: MessageKey,
  ): void => {
    if (!result.ok) {
      showShellToast(localize(t, result) ?? result.message, { tone: "error" });
      return;
    }
    setEngine(result.engine);
    if (result.engine.strata.lastErrorKind !== undefined && result.engine.strata.phase === "error") {
      showShellToast(t(errorKey(result.engine.strata.lastErrorKind)), { tone: "error" });
      return;
    }
    showShellToast(t(okKey));
  };

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setNotice(undefined);
    if (choice === "strata") {
      setBusy(false);
      return;
    }
    const ollamaModel = model.includes("/") ? model : `ollama/${model || "llama3.2"}`;
    const result = await props.agents.setEnvoyLlm(
      choice === "ollama"
        ? { provider: "ollama", model: ollamaModel, baseUrl: "", clearApiKey: true }
        : {
            provider: "openai",
            model,
            baseUrl,
            ...(clearKey && apiKey.length === 0 ? { clearApiKey: true } : apiKey.length > 0 ? { apiKey } : {}),
          },
    );
    setBusy(false);
    if (!result.ok) {
      setNotice(localize(t, result) ?? result.message);
      return;
    }
    setChoice(choiceFor(result.provider));
    setModel(modelField(result.provider, result.model));
    setBaseUrl(result.baseUrl ?? "");
    setApiKeySet(result.apiKeySet);
    setApiKey("");
    setClearKey(false);
    setSuggestions(result.options);
    setNotice(t("settings.agents.envoyLlm.saved"));
  };

  const ollamaModels = [
    ...new Set([
      ...(engine?.ollama.modelIds ?? []),
      ...suggestions.filter((option) => option.provider === "ollama").map((option) => option.model),
    ]),
  ];

  return (
    <form className="settings__envoy-llm" onSubmit={(event) => void onSubmit(event)}>
      <p className="settings__note">{t("settings.agents.envoyLlm.note")}</p>
      <div className="settings__local">
        <span className="setting__title">{t("settings.agents.envoyLlm.local.heading")}</span>
        <p className="setting__detail">{t("settings.agents.envoyLlm.local.detail")}</p>
        <div className="settings__local-choice" role="group" aria-label={t("settings.agents.envoyLlm.local.heading")}>
          {(["ollama", "strata", "cloud"] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={choice === id ? "button button--secondary button--small" : "button button--ghost button--small"}
              aria-pressed={choice === id}
              onClick={() => setChoice(id)}
            >
              {t(CHOICE_KEY[id])}
            </button>
          ))}
        </div>

        {choice === "ollama" ? (
          <>
            <p className="settings__note" role="status">
              {engine?.ollama.up ? t("settings.agents.envoyLlm.ollama.up") : t("settings.agents.envoyLlm.ollama.down")}
            </p>
            <label className="settings__field">
              <span className="setting__title">{t("settings.agents.envoyLlm.model")}</span>
              <input
                type="text"
                className="input"
                value={model}
                list={listId}
                onChange={(event) => setModel(event.target.value)}
              />
              <datalist id={listId}>
                {ollamaModels.map((id) => (
                  <option key={id} value={`ollama/${id}`} />
                ))}
              </datalist>
            </label>
          </>
        ) : null}

        {choice === "strata" && strata !== undefined ? (
          <div>
            <p className="setting__detail">{t("settings.agents.envoyLlm.strata.detail")}</p>
            <p className="setting__detail">{t("settings.agents.envoyLlm.strata.coderDetail")}</p>
            {working ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.working")}
              </p>
            ) : null}
            {strata.serving ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.serving")}
              </p>
            ) : (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.notRunning")}
              </p>
            )}
            {strata.borrowed ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.borrowed")}
              </p>
            ) : null}
            {strata.memoryNote ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.memory")}
              </p>
            ) : null}
            {selected !== undefined && !selected.diskOk ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.disk")}
              </p>
            ) : null}
            <label className="settings__field">
              <span className="setting__title">{t("settings.agents.envoyLlm.strata.region")}</span>
              <select
                className="select"
                value={strata.downloadRegion}
                disabled={working}
                onChange={(event) => {
                  const region = event.target.value as "auto" | "cn" | "global";
                  void props.agents.setStrataDownloadRegion(region).then((result) => {
                    if (!result.ok) {
                      finish(result, "settings.agents.envoyLlm.strata.done");
                      return;
                    }
                    setEngine(result.engine);
                  });
                }}
              >
                <option value="auto">{t("settings.agents.envoyLlm.strata.region.auto")}</option>
                <option value="cn">{t("settings.agents.envoyLlm.strata.region.cn")}</option>
                <option value="global">{t("settings.agents.envoyLlm.strata.region.global")}</option>
              </select>
            </label>
            {strata.effectiveRegion === "cn" ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.strata.region.cnNote")}
              </p>
            ) : null}
            <label className="settings__field">
              <span className="setting__title">{t("settings.agents.envoyLlm.model")}</span>
              <select className="select" value={familyId} onChange={(event) => setFamilyId(event.target.value)}>
                {strata.catalog.map((row) => (
                  <option key={row.id} value={row.id} disabled={row.fit === "does-not-fit"}>
                    {t(FAMILY_KEY[row.id] ?? "settings.agents.envoyLlm.family.coder")} · {row.model} — {t(FIT_KEY[row.fit])}
                  </option>
                ))}
              </select>
            </label>
            <p className="settings__note">{t("settings.agents.envoyLlm.strata.sized")}</p>
            <div className="settings__local-actions">
              {!strata.cliInstalled ? (
                <button
                  type="button"
                  className="button button--secondary button--small"
                  disabled={working}
                  onClick={() => void props.agents.installStrata().then((result) => finish(result, "settings.agents.envoyLlm.strata.done"))}
                >
                  {t("settings.agents.envoyLlm.strata.install")}
                </button>
              ) : (
                <button
                  type="button"
                  className="button button--secondary button--small"
                  disabled={working || strata.serving || strata.borrowed || selected === undefined || !selected.diskOk}
                  onClick={() =>
                    void props.agents.downloadStrata(familyId).then((result) => finish(result, "settings.agents.envoyLlm.strata.done"))
                  }
                >
                  {t("settings.agents.envoyLlm.strata.download")}
                </button>
              )}
              <button
                type="button"
                className="button button--ghost button--small"
                disabled={
                  working ||
                  strata.borrowed ||
                  strata.serving ||
                  strata.familyId === undefined ||
                  strata.familyId !== familyId
                }
                onClick={() => void props.agents.startStrata(familyId).then((result) => finish(result, "settings.agents.envoyLlm.strata.done"))}
              >
                {t("settings.agents.envoyLlm.strata.start")}
              </button>
              <button
                type="button"
                className="button button--ghost button--small"
                disabled={working || strata.borrowed}
                onClick={() => void props.agents.stopStrata().then((result) => finish(result, "settings.agents.envoyLlm.strata.stopped"))}
              >
                {t("settings.agents.envoyLlm.strata.stop")}
              </button>
              {working ? (
                <button type="button" className="button button--ghost button--small" onClick={() => void props.agents.cancelStrata().then((result) => finish(result, "settings.agents.envoyLlm.strata.stopped"))}>
                  {t("settings.agents.envoyLlm.strata.cancel")}
                </button>
              ) : null}
            </div>
            {strata.bundled ? (
              <>
                <label className="settings__field-label">
                  <input type="checkbox" checked={deletePacks} onChange={(event) => setDeletePacks(event.target.checked)} />
                  <span>{t("settings.agents.envoyLlm.strata.deleteModels")}</span>
                </label>
                <button
                  type="button"
                  className="button button--ghost button--small"
                  disabled={working || !deletePacks}
                  onClick={() =>
                    void props.agents.uninstallStrata(true).then((result) => finish(result, "settings.agents.envoyLlm.strata.modelsDeleted"))
                  }
                >
                  {t("settings.agents.envoyLlm.strata.deleteModels")}
                </button>
              </>
            ) : (
              <>
                <label className="settings__field-label">
                  <input type="checkbox" checked={deletePacks} onChange={(event) => setDeletePacks(event.target.checked)} />
                  <span>{t("settings.agents.envoyLlm.strata.deletePacks")}</span>
                </label>
                <button
                  type="button"
                  className="button button--ghost button--small"
                  disabled={working}
                  onClick={() => void props.agents.uninstallStrata(deletePacks).then((result) => finish(result, "settings.agents.envoyLlm.strata.stopped"))}
                >
                  {t("settings.agents.envoyLlm.strata.remove")}
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>

      {choice === "cloud" ? (
        <>
          <label className="settings__field">
            <span className="setting__title">{t("settings.agents.envoyLlm.baseUrl")}</span>
            <input
              type="text"
              className="input"
              value={baseUrl}
              placeholder={t("settings.agents.envoyLlm.baseUrl.placeholder")}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
            <span className="setting__detail">{t("settings.agents.envoyLlm.baseUrl.detail")}</span>
          </label>
          <label className="settings__field">
            <span className="setting__title">{t("settings.agents.envoyLlm.model")}</span>
            <input
              type="text"
              className="input"
              value={model}
              list={listId}
              placeholder={t("settings.agents.envoyLlm.model.placeholder")}
              onChange={(event) => setModel(event.target.value)}
            />
            <datalist id={listId}>
              {suggestions.map((option) => (
                <option key={option.id} value={modelField(option.provider, option.model)} />
              ))}
            </datalist>
            <span className="setting__detail">{t("settings.agents.envoyLlm.model.detail")}</span>
          </label>
          <label className="settings__field">
            <span className="setting__title">{t("settings.agents.envoyLlm.apiKey")}</span>
            {apiKeySet && !clearKey ? (
              <p className="settings__note" role="status">
                {t("settings.agents.envoyLlm.apiKey.saved")}{" "}
                <button
                  type="button"
                  className="settings__link"
                  onClick={() => {
                    setClearKey(true);
                    setApiKey("");
                  }}
                >
                  {t("settings.agents.envoyLlm.apiKey.clear")}
                </button>
              </p>
            ) : (
              <input
                type="password"
                className="input"
                value={apiKey}
                autoComplete="off"
                placeholder={t("settings.agents.envoyLlm.apiKey.placeholder")}
                onChange={(event) => setApiKey(event.target.value)}
              />
            )}
            <span className="setting__detail">{t("settings.agents.envoyLlm.apiKey.detail")}</span>
          </label>
          {notice !== undefined ? (
            <p className="settings__note" role="status">
              {notice}
            </p>
          ) : null}
          <button type="submit" className="button button--secondary button--small" disabled={busy || model.trim() === ""}>
            {busy ? t("settings.agents.envoyLlm.saving") : t("settings.agents.envoyLlm.save")}
          </button>
        </>
      ) : choice === "ollama" ? (
        <>
          {notice !== undefined ? (
            <p className="settings__note" role="status">
              {notice}
            </p>
          ) : null}
          <button type="submit" className="button button--secondary button--small" disabled={busy || model.trim() === ""}>
            {busy ? t("settings.agents.envoyLlm.saving") : t("settings.agents.envoyLlm.save")}
          </button>
        </>
      ) : null}
    </form>
  );
}
