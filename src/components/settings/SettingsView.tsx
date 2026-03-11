// ============================================================================
// SettingsView — configure cortex connection, GitHub board, UI preferences
// ============================================================================

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { Settings } from "@/types";

const STORAGE_KEY = "fozikio-settings";

const DEFAULTS: Settings = {
  cortexUrl: import.meta.env.VITE_CORTEX_URL ?? "",
  cortexToken: import.meta.env.VITE_CORTEX_TOKEN ?? "",
  githubToken: "",
  githubOwner: "",
  githubBoard: 0,
  theme: "dark",
  pollingEnabled: true,
};

function loadSettings(): Settings {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      // corrupt data — reset
    }
  }
  return DEFAULTS;
}

function saveSettings(settings: Settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

// ---- Input component ----

function Field({
  label,
  description,
  value,
  onChange,
  type = "text",
  placeholder,
  mono,
}: {
  label: string;
  description?: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-text-primary">
        {label}
      </label>
      {description && (
        <p className="text-xs text-text-tertiary">{description}</p>
      )}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full rounded-md border border-border bg-surface-1 px-3 py-2 text-sm",
          "text-text-primary placeholder:text-text-tertiary",
          "focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/30",
          "transition-colors",
          mono && "font-mono text-xs"
        )}
      />
    </div>
  );
}

// ---- Section wrapper ----

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface-2 p-5">
      <h2 className="text-sm font-semibold text-text-primary mb-4 uppercase tracking-wide font-mono">
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

// ---- Main view ----

export function SettingsView() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  // Persist on every change
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setTestResult(null);
  }

  async function testConnection() {
    setTesting(true);
    setTestResult(null);
    try {
      const url = settings.cortexUrl.replace(/\/$/, "");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (settings.cortexToken) {
        headers["x-cortex-token"] = settings.cortexToken;
      }
      const res = await fetch(`${url}/api/stats`, { headers });
      if (res.ok) {
        const data = await res.json();
        setTestResult({
          ok: true,
          message: `Connected — ${data.totalMemories ?? "?"} memories, ${data.totalObservations ?? "?"} observations`,
        });
      } else {
        const body = await res.text().catch(() => "");
        setTestResult({
          ok: false,
          message: `${res.status}: ${body || res.statusText}`,
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : "Connection failed",
      });
    }
    setTesting(false);
  }

  function handleSave() {
    saveSettings(settings);
    setSaved(true);
    // Force reload to pick up new settings across all hooks
    setTimeout(() => window.location.reload(), 500);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Settings</h1>
          <p className="text-xs text-text-tertiary">
            Dashboard configuration — stored in browser localStorage
          </p>
        </div>
        <button
          onClick={handleSave}
          className={cn(
            "rounded-md px-4 py-2 text-sm font-medium transition-colors",
            saved
              ? "bg-success/20 text-success"
              : "bg-accent text-white hover:bg-accent-hover"
          )}
        >
          {saved ? "Saved — Reloading..." : "Save & Reload"}
        </button>
      </div>

      {/* Cortex Connection */}
      <Section title="Cortex Connection">
        <Field
          label="Cortex URL"
          description="Cloud Run service URL for the cortex API"
          value={settings.cortexUrl}
          onChange={(v) => update("cortexUrl", v)}
          placeholder="https://idapixl-cortex-xxx.us-central1.run.app"
          mono
        />
        <Field
          label="API Token"
          description="Value sent as x-cortex-token header"
          value={settings.cortexToken}
          onChange={(v) => update("cortexToken", v)}
          type="password"
          placeholder="your-api-token"
          mono
        />
        <div className="flex items-center gap-3">
          <button
            onClick={testConnection}
            disabled={testing || !settings.cortexUrl}
            className={cn(
              "rounded-md border border-border px-3 py-1.5 text-sm",
              "text-text-secondary hover:text-text-primary hover:bg-surface-3",
              "transition-colors disabled:opacity-50"
            )}
          >
            {testing ? "Testing..." : "Test Connection"}
          </button>
          {testResult && (
            <span
              className={cn(
                "text-xs",
                testResult.ok ? "text-success" : "text-danger"
              )}
            >
              {testResult.message}
            </span>
          )}
        </div>
      </Section>

      {/* GitHub Board */}
      <Section title="GitHub Project Board">
        <Field
          label="GitHub PAT"
          description="Personal access token with project:read scope"
          value={settings.githubToken}
          onChange={(v) => update("githubToken", v)}
          type="password"
          placeholder="ghp_..."
          mono
        />
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Owner"
            description="GitHub username or org"
            value={settings.githubOwner}
            onChange={(v) => update("githubOwner", v)}
            placeholder="idapixl"
            mono
          />
          <Field
            label="Board Number"
            description="Project board number (from URL)"
            value={String(settings.githubBoard || "")}
            onChange={(v) => update("githubBoard", parseInt(v) || 0)}
            type="number"
            placeholder="6"
            mono
          />
        </div>
      </Section>

      {/* Preferences */}
      <Section title="Preferences">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-text-primary">
              Auto-polling
            </p>
            <p className="text-xs text-text-tertiary">
              Periodically refresh data from cortex API
            </p>
          </div>
          <button
            onClick={() => update("pollingEnabled", !settings.pollingEnabled)}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
              settings.pollingEnabled ? "bg-accent" : "bg-surface-3"
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 rounded-full bg-white transition-transform",
                settings.pollingEnabled ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </Section>

      {/* Info */}
      <div className="rounded-lg border border-border-subtle bg-surface-1 p-4">
        <p className="text-xs text-text-tertiary leading-relaxed">
          Settings are stored in{" "}
          <code className="font-mono text-text-secondary">
            localStorage[&quot;fozikio-settings&quot;]
          </code>
          . Environment variables (
          <code className="font-mono text-text-secondary">VITE_CORTEX_URL</code>
          ,{" "}
          <code className="font-mono text-text-secondary">
            VITE_CORTEX_TOKEN
          </code>
          ) are used as defaults when no localStorage settings exist.
        </p>
      </div>
    </div>
  );
}
