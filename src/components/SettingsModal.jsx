import { useState, useEffect } from "react";
import { fetchClaudeModels } from "../lib/claude";

export default function SettingsModal({ apiSettings, onSave, onClose }) {
  const [provider,    setProvider]    = useState(apiSettings.provider    || "ollama");
  const [apiKey,      setApiKey]      = useState(apiSettings.apiKey      || "");
  const [claudeModel, setClaudeModel] = useState(apiSettings.claudeModel || "");
  const [showKey,     setShowKey]     = useState(false);
  const [models,      setModels]      = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelError,  setModelError]  = useState("");

  // Charge les modèles dès qu'on a une clé et qu'on est en mode Claude
  useEffect(() => {
    if (provider !== "claude" || apiKey.trim().length < 10) {
      setModels([]);
      return;
    }
    setLoadingModels(true);
    setModelError("");
    fetchClaudeModels(apiKey.trim())
      .then((list) => {
        setModels(list);
        // Sélectionne le modèle sauvegardé s'il existe, sinon le premier
        if (!claudeModel || !list.find((m) => m.id === claudeModel)) {
          setClaudeModel(list[0]?.id || "");
        }
      })
      .catch((e) => setModelError(e.message))
      .finally(() => setLoadingModels(false));
  }, [provider, apiKey]);

  function handleSave() {
    onSave({ provider, apiKey: apiKey.trim(), claudeModel });
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>⚙ Paramètres IA</h2>

        {/* ── Sélecteur provider ── */}
        <div className="provider-selector">
          <button
            type="button"
            className={`provider-btn ${provider === "ollama" ? "active" : ""}`}
            onClick={() => setProvider("ollama")}
          >
            🖥 Ollama
            <span className="provider-sub">local · gratuit</span>
          </button>
          <button
            type="button"
            className={`provider-btn ${provider === "claude" ? "active" : ""}`}
            onClick={() => setProvider("claude")}
          >
            ✦ Claude API
            <span className="provider-sub">cloud · clé requise</span>
          </button>
        </div>

        {/* ── Section Ollama ── */}
        {provider === "ollama" && (
          <div className="settings-section">
            <p className="settings-info">
              Ollama doit tourner sur <strong>http://localhost:11434</strong>.<br />
              Installe un modèle : <code>ollama pull llama3.2</code><br />
              Pour les images : <code>ollama pull llava</code>
            </p>
          </div>
        )}

        {/* ── Section Claude ── */}
        {provider === "claude" && (
          <div className="settings-section">
            <label>
              Clé API Anthropic
              <div className="api-key-row">
                <input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-ant-..."
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="btn-toggle-key"
                  onClick={() => setShowKey((v) => !v)}
                  title={showKey ? "Masquer" : "Afficher"}
                >
                  {showKey ? "🙈" : "👁"}
                </button>
              </div>
              <a
                className="api-key-link"
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noreferrer"
              >
                Obtenir une clé sur console.anthropic.com →
              </a>
            </label>

            <label>
              Modèle
              {loadingModels ? (
                <input value="Chargement des modèles…" disabled />
              ) : modelError ? (
                <input value={`Erreur : ${modelError}`} disabled style={{ color: "#fca5a5" }} />
              ) : models.length > 0 ? (
                <select value={claudeModel} onChange={(e) => setClaudeModel(e.target.value)}>
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              ) : (
                <input value="Entre ta clé pour charger les modèles" disabled />
              )}
            </label>
          </div>
        )}

        <div className="form-actions">
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn-primary" onClick={handleSave}>Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
