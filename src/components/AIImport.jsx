import { useState, useEffect, useRef } from "react";
import { analyzeText as claudeText, analyzeImage as claudeImage, fetchPageText } from "../lib/claude";
import { getModels, isVisionModel, analyzeText as ollamaText, analyzeImage as ollamaImage } from "../lib/ollama";
import { loadMyTeams } from "../lib/storage";

// ─── Sous-composant : ligne de résultat éditable ──

function ResultItem({ match, index, checked, onToggle, onChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(match);

  function handleField(field, value) {
    const updated = { ...draft, [field]: value };
    setDraft(updated);
    onChange(index, updated);
  }

  function toDatetimeLocal(iso) {
    if (!iso) return "";
    const d   = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  return (
    <div className="ai-result-item">
      <input type="checkbox" checked={checked} onChange={() => onToggle(index)} />

      {editing ? (
        <div className="ai-result-edit">
          <input placeholder="Jeu"       value={draft.game       || ""} onChange={(e) => handleField("game",       e.target.value)} />
          <input placeholder="Adversaire" value={draft.team      || ""} onChange={(e) => handleField("team",       e.target.value)} />
          <input placeholder="Tournoi"   value={draft.tournament || ""} onChange={(e) => handleField("tournament", e.target.value)} />
          <input type="datetime-local"   value={toDatetimeLocal(draft.date)} onChange={(e) => handleField("date", e.target.value)} />
          <button className="ai-edit-btn" onClick={() => setEditing(false)} title="Valider">✓</button>
        </div>
      ) : (
        <span className="ai-result-text">
          {draft.game ? <strong>{draft.game}</strong> : <em className="ai-null">jeu inconnu</em>}
          {draft.team       ? ` vs ${draft.team}`       : ""}
          {draft.tournament ? ` · ${draft.tournament}`  : ""}
          {draft.date
            ? ` — ${new Date(draft.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`
            : ""}
        </span>
      )}

      {!editing && (
        <button className="ai-edit-btn" onClick={() => setEditing(true)} title="Modifier">✏</button>
      )}
    </div>
  );
}

// ─── Composant principal ──────────────────────────

export default function AIImport({ onImport, onClose, apiSettings }) {
  const [tab,          setTab]          = useState("url");
  const [myTeam,       setMyTeam]       = useState("");
  const [myTeams,      setMyTeams]      = useState([]);
  const [url,          setUrl]          = useState("");
  const [imageBase64,  setImageBase64]  = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");
  const [results,      setResults]      = useState(null);
  const [selected,     setSelected]     = useState([]);

  // Ollama
  const [ollamaModels,  setOllamaModels]  = useState([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [ollamaReady,   setOllamaReady]   = useState(true);

  const fileRef    = useRef();
  const provider   = apiSettings?.provider || "ollama";
  const hasClaudeKey = Boolean(apiSettings?.apiKey);

  useEffect(() => {
    loadMyTeams().then((teams) => {
      setMyTeams(teams);
      if (teams.length > 0) setMyTeam(teams[0]);
    });

    if (provider === "ollama") {
      getModels()
        .then((list) => {
          setOllamaModels(list);
          setOllamaReady(list.length > 0);
          if (list.length > 0) setSelectedModel(list[0].name);
        })
        .catch(() => {
          setOllamaReady(false);
          setError("Ollama n'est pas accessible sur http://localhost:11434");
        });
    }
  }, [provider]);

  const visionModels  = ollamaModels.filter((m) => isVisionModel(m.name));
  const activeModels  = tab === "image" ? visionModels : ollamaModels;

  // ─── Image ────────────────────────────────────

  function readFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(ev.target.result);
      setImageBase64(ev.target.result.split(",")[1]);
    };
    reader.readAsDataURL(file);
  }

  // ─── Analyse ─────────────────────────────────

  async function handleAnalyze() {
    setError("");
    setResults(null);
    setLoading(true);
    try {
      let matches;

      if (provider === "claude") {
        if (!hasClaudeKey) { setError("Configure ta clé API dans les paramètres ⚙."); return; }
        const { apiKey, claudeModel } = apiSettings;
        if (tab === "url") {
          if (!url) { setError("Entre une URL."); return; }
          const text = await fetchPageText(url);
          if (!text) { setError("Page vide ou non lisible."); return; }
          matches = await claudeText(text, apiKey, claudeModel, myTeam);
        } else {
          if (!imageBase64) { setError("Sélectionne une image."); return; }
          matches = await claudeImage(imageBase64, apiKey, claudeModel, myTeam);
        }

      } else {
        // Ollama
        if (!ollamaReady) { setError("Ollama n'est pas accessible sur http://localhost:11434"); return; }
        if (tab === "url") {
          if (!url) { setError("Entre une URL."); return; }
          const text = await fetchPageText(url);
          if (!text) { setError("Page vide ou non lisible."); return; }
          matches = await ollamaText(text, selectedModel, myTeam);
        } else {
          if (!imageBase64) { setError("Sélectionne une image."); return; }
          if (visionModels.length === 0) { setError("Aucun modèle vision. Installe llava : ollama pull llava"); return; }
          matches = await ollamaImage(imageBase64, selectedModel, myTeam);
        }
      }

      setResults(matches);
      setSelected(matches.map((_, i) => i));
    } catch (e) {
      setError(e.message || "Erreur lors de l'analyse.");
    } finally {
      setLoading(false);
    }
  }

  // ─── Résultats ────────────────────────────────

  function toggleSelect(i) {
    setSelected((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]);
  }

  function updateResult(i, updated) {
    setResults((prev) => prev.map((m, idx) => (idx === i ? updated : m)));
  }

  function handleImport() {
    const toImport = results
      .filter((_, i) => selected.includes(i))
      .map((m) => ({ ...m, id: crypto.randomUUID() }));
    onImport(toImport);
    onClose();
  }

  const canAnalyze = provider === "claude" ? hasClaudeKey : ollamaReady;

  // ─── Rendu ───────────────────────────────────

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-ai" onClick={(e) => e.stopPropagation()}>
        <h2>🤖 Import IA</h2>

        {/* Badge provider actif */}
        <div className="ai-provider-badge">
          {provider === "claude"
            ? <span className="badge-claude">✦ Claude API</span>
            : <span className="badge-ollama">🖥 Ollama local</span>}
        </div>

        {/* Avertissements */}
        {provider === "claude" && !hasClaudeKey && (
          <p className="ai-warning">⚠ Clé API manquante — configure-la dans les paramètres ⚙</p>
        )}
        {provider === "ollama" && !ollamaReady && (
          <p className="ai-warning">⚠ Ollama inaccessible sur localhost:11434</p>
        )}

        {error && <p className="ai-error">{error}</p>}

        <div className="ai-tabs">
          <button className={`ai-tab ${tab === "url"   ? "active" : ""}`} onClick={() => { setTab("url");   setResults(null); setError(""); }}>🌐 Site web</button>
          <button className={`ai-tab ${tab === "image" ? "active" : ""}`} onClick={() => { setTab("image"); setResults(null); setError(""); }}>🖼 Image</button>
        </div>

        <label>
          Mon équipe <span className="optional">(optionnel)</span>
          {myTeams.length > 0 ? (
            <select value={myTeam} onChange={(e) => setMyTeam(e.target.value)}>
              {myTeams.map((t) => <option key={t}>{t}</option>)}
              <option value="">— Aucune —</option>
            </select>
          ) : (
            <input value={myTeam} onChange={(e) => setMyTeam(e.target.value)} placeholder="Nom de ton équipe" />
          )}
        </label>

        {/* Sélecteur modèle Ollama */}
        {provider === "ollama" && (
          <label>
            Modèle Ollama
            {activeModels.length > 0 ? (
              <select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)}>
                {activeModels.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
              </select>
            ) : (
              <input value={tab === "image" ? "Aucun modèle vision (ollama pull llava)" : "Connexion…"} disabled />
            )}
          </label>
        )}

        {tab === "url" && (
          <label>
            URL du planning
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://liquipedia.net/..." type="url" />
          </label>
        )}

        {tab === "image" && (
          <div className="ai-upload"
            onClick={() => fileRef.current.click()}
            onDrop={(e) => { e.preventDefault(); readFile(e.dataTransfer.files[0]); }}
            onDragOver={(e) => e.preventDefault()}
          >
            {imagePreview
              ? <img src={imagePreview} alt="preview" className="ai-preview" />
              : <span>Clique ou glisse une image ici</span>}
            <input ref={fileRef} type="file" accept="image/*" onChange={(e) => readFile(e.target.files[0])} style={{ display: "none" }} />
          </div>
        )}

        {results !== null && (
          <div className="ai-results">
            <p className="ai-results-title">
              {results.length === 0 ? "Aucun match trouvé" : `${results.length} match(s) trouvé(s) :`}
            </p>
            {results.map((m, i) => (
              <ResultItem key={i} index={i} match={m} checked={selected.includes(i)} onToggle={toggleSelect} onChange={updateResult} />
            ))}
          </div>
        )}

        <div className="form-actions">
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          {results === null ? (
            <button className="btn-primary" onClick={handleAnalyze} disabled={loading || !canAnalyze}>
              {loading ? <span className="ai-spinner" /> : "Analyser"}
            </button>
          ) : (
            <button className="btn-primary" onClick={handleImport} disabled={selected.length === 0}>
              Importer ({selected.length})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
