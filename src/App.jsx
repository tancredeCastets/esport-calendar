import { useState, useEffect } from "react";
import CalendarView from "./components/CalendarView";
import MatchForm from "./components/MatchForm";
import MatchDetail from "./components/MatchDetail";
import AIImport from "./components/AIImport";
import SettingsModal from "./components/SettingsModal";
import { loadMatches, saveMatches, loadGameSettings, saveGameSettings, loadTeamSettings, saveTeamSettings, loadApiSettings, saveApiSettings } from "./lib/storage";
import { notifyBackground } from "./lib/notifications";
import { exportIcal } from "./lib/ical";
import "./index.css";

export default function App() {
  const [matches, setMatches]             = useState([]);
  const [showForm, setShowForm]           = useState(false);
  const [showAI, setShowAI]               = useState(false);
  const [editingMatch, setEditingMatch]   = useState(null);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [gameSettings, setGameSettings]   = useState({});
  const [teamSettings, setTeamSettings]   = useState({});
  const [apiSettings,  setApiSettings]    = useState({ provider: "ollama", apiKey: "", claudeModel: "claude-3-5-haiku-20241022" });
  const [showSettings, setShowSettings]   = useState(false);

  useEffect(() => {
    loadMatches().then(setMatches);
    loadGameSettings().then(setGameSettings);
    loadTeamSettings().then(setTeamSettings);
    loadApiSettings().then(setApiSettings);
  }, []);

  function updateApiSettings(updated) {
    setApiSettings(updated);
    saveApiSettings(updated);
  }

  function updateGameSettings(updated) {
    setGameSettings(updated);
    saveGameSettings(updated);
  }

  function updateTeamSettings(updated) {
    setTeamSettings(updated);
    saveTeamSettings(updated);
  }

  function persistMatches(updated) {
    setMatches(updated);
    saveMatches(updated);
    notifyBackground(updated);
  }

  const deleteMatch = (id) =>
    persistMatches(matches.filter((m) => m.id !== id));

  const updateMatch = (id, changes) =>
    persistMatches(matches.map((m) => (m.id === id ? { ...m, ...changes } : m)));

  function saveMatch(match) {
    const exists = matches.some((m) => m.id === match.id);
    if (exists) {
      persistMatches(matches.map((m) => (m.id === match.id ? match : m)));
    } else {
      persistMatches([...matches, match]);
    }
  }

  function importMatches(newMatches) {
    persistMatches([...matches, ...newMatches]);
  }

  function cleanOldMatches() {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const kept = matches.filter((m) => {
      if (!m.date) return false;
      const ref = m.end
        ? new Date(m.end).getTime()
        : new Date(m.date).getTime();
      return !isNaN(ref) && ref >= cutoff;
    });
    if (kept.length === matches.length) return;
    if (window.confirm(`Supprimer ${matches.length - kept.length} match(s) terminé(s) depuis plus de 7 jours ?`)) {
      persistMatches(kept);
    }
  }

  function closeForm() {
    setShowForm(false);
    setEditingMatch(null);
  }

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-title">Esport Calendar</span>
        <div className="header-actions">
          <button className="btn-settings" onClick={() => setShowSettings(true)} title="Paramètres">
            ⚙
          </button>
          <button className="btn-export" onClick={() => exportIcal(matches)} title="Exporter en iCal (.ics)">
            📅
          </button>
          <button className="btn-clean" onClick={cleanOldMatches} title="Supprimer les matchs de +7 jours">
            🗑
          </button>
          <button className="btn-ai" onClick={() => setShowAI(true)} title="Import IA">
            🤖
          </button>
          <button className="btn-add" onClick={() => setShowForm(true)} title="Ajouter un match">
            +
          </button>
        </div>
      </header>

      <div className="calendar-wrapper">
        <CalendarView
          matches={matches}
          onEventClick={setSelectedMatch}
          onUpdateMatch={updateMatch}
          gameSettings={gameSettings}
          onGameSettingsChange={updateGameSettings}
          teamSettings={teamSettings}
        />
      </div>

      {matches.length === 0 && (
        <p className="empty-hint">Aucun match planifié — clique sur + pour en ajouter un.</p>
      )}

      {(showForm || editingMatch) && (
        <MatchForm
          onSave={saveMatch}
          onClose={closeForm}
          initialMatch={editingMatch}
          teamSettings={teamSettings}
          onTeamSettingsChange={updateTeamSettings}
        />
      )}

      {showAI && (
        <AIImport
          onImport={importMatches}
          onClose={() => setShowAI(false)}
          apiSettings={apiSettings}
        />
      )}

      {showSettings && (
        <SettingsModal
          apiSettings={apiSettings}
          onSave={updateApiSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {selectedMatch && (
        <MatchDetail
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onDelete={(id) => { deleteMatch(id); setSelectedMatch(null); }}
          onEdit={(match) => { setSelectedMatch(null); setEditingMatch(match); }}
        />
      )}
    </div>
  );
}
