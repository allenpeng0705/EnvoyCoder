import type { JSX } from "react"
import { useCallback, useEffect, useState } from "react"

import { useI18n } from "../../i18n/context.js"
import type { AgentActions, BrowserLoginView } from "../../state/agent-actions.js"

export function BrowserLoginsPanel(props: { agents: AgentActions }): JSX.Element | null {
  const { t, locale } = useI18n()
  const [logins, setLogins] = useState<BrowserLoginView[] | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState<string | undefined>(undefined)
  const [notice, setNotice] = useState<string | undefined>(undefined)
  const agents = props.agents

  const refresh = useCallback(async (): Promise<void> => {
    if (!agents.listBrowserLogins) return
    setBusy(true)
    setNotice(undefined)
    try {
      const result = await agents.listBrowserLogins()
      if (result.ok) setLogins(result.logins)
      else setNotice(t("settings.browserLogins.loadFailed"))
    } catch {
      setNotice(t("settings.browserLogins.loadFailed"))
    } finally {
      setBusy(false)
    }
  }, [agents, t])

  useEffect(() => {
    void refresh()
  }, [refresh])

  if (!agents.listBrowserLogins || !agents.deleteBrowserLogin) return null

  const remove = async (id: string): Promise<void> => {
    if (!agents.deleteBrowserLogin) return
    setBusy(true)
    setNotice(undefined)
    try {
      const result = await agents.deleteBrowserLogin(id)
      if (result.ok) {
        setLogins(result.logins)
        setConfirming(undefined)
        setNotice(t("settings.browserLogins.deleted"))
      } else {
        setNotice(t("settings.browserLogins.deleteFailed"))
      }
    } catch {
      setNotice(t("settings.browserLogins.deleteFailed"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="settings__block" aria-labelledby="settings-browser-logins">
      <h3 id="settings-browser-logins" className="settings__heading">
        {t("settings.browserLogins.heading")}
      </h3>
      <p className="settings__note">{t("settings.browserLogins.note")}</p>

      {logins === undefined && busy ? (
        <p className="settings__note" role="status">{t("settings.browserLogins.loading")}</p>
      ) : null}

      {logins?.length === 0 ? (
        <div className="setting">
          <div className="setting__text">
            <p className="setting__title">{t("settings.browserLogins.empty")}</p>
            <p className="setting__detail">{t("settings.browserLogins.emptyDetail")}</p>
          </div>
        </div>
      ) : null}

      {logins?.map((login) => (
        <div className="setting" key={login.id}>
          <div className="setting__text" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            <p className="setting__title">{login.name}</p>
            {login.sites.length > 0 ? <p className="setting__detail">{login.sites.join(", ")}</p> : null}
            <p className="setting__detail">
              {[
                t(login.scope === "workspace" ? "settings.browserLogins.workspace" : "settings.browserLogins.session"),
                login.workspace,
                login.expiresAt > Date.now()
                  ? t("settings.browserLogins.expires", {
                      date: new Date(login.expiresAt).toLocaleDateString(locale),
                    })
                  : t("settings.browserLogins.expired"),
              ].filter(Boolean).join(" · ")}
            </p>
            {confirming === login.id ? (
              <>
                <p className="setting__title" style={{ marginTop: "var(--space-2)" }}>
                  {t("settings.browserLogins.confirm")}
                </p>
                <p className="setting__detail">{t("settings.browserLogins.confirmDetail")}</p>
              </>
            ) : null}
          </div>
          <div className="setting__control" style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
            {confirming === login.id ? (
              <>
                <button
                  type="button"
                  className="button button--danger"
                  disabled={busy}
                  onClick={() => void remove(login.id)}
                >
                  {busy ? t("settings.browserLogins.deleting") : t("settings.browserLogins.delete")}
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={busy}
                  onClick={() => {
                    setConfirming(undefined)
                    setNotice(undefined)
                  }}
                >
                  {t("settings.browserLogins.cancel")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="button"
                disabled={busy}
                aria-label={t("settings.browserLogins.deleteLabel", { name: login.name })}
                onClick={() => {
                  setConfirming(login.id)
                  setNotice(undefined)
                }}
              >
                {t("settings.browserLogins.delete")}
              </button>
            )}
          </div>
        </div>
      ))}

      {notice !== undefined ? <p className="settings__note" role="status">{notice}</p> : null}
      <button type="button" className="button" disabled={busy} onClick={() => void refresh()}>
        {t("settings.browserLogins.refresh")}
      </button>
    </section>
  )
}
