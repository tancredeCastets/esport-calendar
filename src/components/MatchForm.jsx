import { useState, useEffect, useRef } from "react";
import { loadCustomGames, saveCustomGames, loadMyTeams, saveMyTeams } from "../lib/storage";

const BASE_GAMES = ["Valorant", "League of Legends", "CS2", "Rocket League", "Fortnite"];

// Convertit une date ISO en format compatible avec datetime-local
function toDatetimeLocal(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

export default function MatchForm({ onSave, onClose, initialMatch, teamSettings = {}, onTeamSettingsChange }) {
  const isEditing    = Boolean(initialMatch);
  const myLogoRef    = useRef();
  const teamLogoRef  = useRef();

  const [games, setGames]                       = useState([...BASE_GAMES, "Autre"]);
  const [myTeams, setMyTeams]                   = useState([]);
  const [customGameInput, setCustomGameInput]   = useState("");
  const [newTeamInput, setNewTeamInput]         = useState("");
  const [form, setForm] = useState({
    myTeam:     initialMatch?.myTeam     ?? "",
    team:       initialMatch?.team       ?? "",
    game:       initialMatch?.game       ?? BASE_GAMES[0],
    tournament: initialMatch?.tournament ?? "",
    date:       toDatetimeLocal(initialMatch?.date),
  });

  useEffect(() => {
    loadCustomGames().then((saved) => {
      const all = [...BASE_GAMES, ...saved, "Autre"];
      setGames(all);
    });
    loadMyTeams().then((saved) => {
      setMyTeams(saved);
      if (!isEditing && saved.length > 0) {
        setForm((prev) => ({ ...prev, myTeam: saved[0] }));
      }
    });
  }, []);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function uploadTeamLogo(teamName, file) {
    if (!file || !teamName) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      onTeamSettingsChange?.({
        ...teamSettings,
        [teamName]: { ...teamSettings[teamName], logo: e.target.result },
      });
    };
    reader.readAsDataURL(file);
  }

  function removeTeamLogo(teamName) {
    if (!teamName) return;
    onTeamSettingsChange?.({
      ...teamSettings,
      [teamName]: { ...teamSettings[teamName], logo: null },
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.date) return;

    let finalGame = form.game;
    if (form.game === "Autre") {
      const name = customGameInput.trim();
      if (!name) return;
      finalGame = name;
      loadCustomGames().then((saved) => {
        if (!saved.includes(name)) saveCustomGames([...saved, name]);
      });
    }

    let finalMyTeam = form.myTeam;
    if (form.myTeam === "__new__" || myTeams.length === 0) {
      const name = newTeamInput.trim();
      if (!name) return;
      finalMyTeam = name;
      const updated = [...myTeams, name];
      setMyTeams(updated);
      saveMyTeams(updated);
    }

    onSave({
      ...form,
      myTeam: finalMyTeam,
      game:   finalGame,
      id:     initialMatch?.id ?? crypto.randomUUID(),
    });
    onClose();
  }

  const addingNewTeam    = form.myTeam === "__new__" || myTeams.length === 0;
  const resolvedMyTeam   = addingNewTeam ? newTeamInput.trim() : form.myTeam;
  const resolvedTeam     = form.team.trim();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{isEditing ? "Modifier le match" : "Ajouter un match"}</h2>
        <form onSubmit={handleSubmit}>

          <label>
            Mon équipe
            {myTeams.length > 0 && (
              <select name="myTeam" value={form.myTeam} onChange={handleChange}>
                {myTeams.map((t) => <option key={t} value={t}>{t}</option>)}
                <option value="__new__">+ Nouvelle équipe…</option>
              </select>
            )}
            {addingNewTeam && (
              <input
                value={newTeamInput}
                onChange={(e) => setNewTeamInput(e.target.value)}
                placeholder="Nom de ton équipe"
                autoFocus={myTeams.length === 0}
                required
              />
            )}
          </label>

          <label>
            Équipe adverse <span className="optional">(optionnel)</span>
            <input
              name="team"
              value={form.team}
              onChange={handleChange}
              placeholder="Team Liquid"
            />
          </label>

          <label>
            Jeu
            <select name="game" value={form.game} onChange={handleChange}>
              {games.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>

          {form.game === "Autre" && (
            <label>
              Nom du jeu
              <input
                value={customGameInput}
                onChange={(e) => setCustomGameInput(e.target.value)}
                placeholder="Street Fighter 6..."
                required
              />
            </label>
          )}

          <label>
            Tournoi <span className="optional">(optionnel)</span>
            <input
              name="tournament"
              value={form.tournament}
              onChange={handleChange}
              placeholder="VCT 2025"
            />
          </label>

          <label>
            Date & heure
            <input
              name="date"
              type="datetime-local"
              value={form.date}
              onChange={handleChange}
              required
            />
          </label>

          {/* ── Logos d'équipes ── */}
          <div className="team-logos-row">

            <div className="team-logo-field">
              <span className="team-logo-label">Logo {resolvedMyTeam || "mon équipe"}</span>
              <div className="team-logo-controls">
                {teamSettings[resolvedMyTeam]?.logo && (
                  <img
                    src={teamSettings[resolvedMyTeam].logo}
                    className="team-logo-thumb"
                    alt="logo"
                  />
                )}
                <label className="btn-upload-small" title="Choisir un logo">
                  📁
                  <input
                    ref={myLogoRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => uploadTeamLogo(resolvedMyTeam, e.target.files[0])}
                  />
                </label>
                {teamSettings[resolvedMyTeam]?.logo && (
                  <button
                    type="button"
                    className="btn-remove-logo"
                    onClick={() => removeTeamLogo(resolvedMyTeam)}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {resolvedTeam && (
              <div className="team-logo-field">
                <span className="team-logo-label">Logo {resolvedTeam}</span>
                <div className="team-logo-controls">
                  {teamSettings[resolvedTeam]?.logo && (
                    <img
                      src={teamSettings[resolvedTeam].logo}
                      className="team-logo-thumb"
                      alt="logo"
                    />
                  )}
                  <label className="btn-upload-small" title="Choisir un logo">
                    📁
                    <input
                      ref={teamLogoRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => uploadTeamLogo(resolvedTeam, e.target.files[0])}
                    />
                  </label>
                  {teamSettings[resolvedTeam]?.logo && (
                    <button
                      type="button"
                      className="btn-remove-logo"
                      onClick={() => removeTeamLogo(resolvedTeam)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            )}

          </div>

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              {isEditing ? "Enregistrer" : "Ajouter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
