import { useState } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

const VIEWS = [
  { key: "timeGridDay",  label: "Jour"    },
  { key: "timeGridWeek", label: "Semaine" },
  { key: "dayGridMonth", label: "Mois"    },
];

const DEFAULT_COLORS = {
  "Valorant":          "#ff4655",
  "League of Legends": "#c69b3a",
  "CS2":               "#f0a500",
  "Rocket League":     "#00a8e8",
  "Fortnite":          "#9b59b6",
};

export default function CalendarView({
  matches,
  onEventClick,
  onUpdateMatch,
  gameSettings,
  onGameSettingsChange,
  teamSettings,
}) {
  const [view, setView]             = useState("timeGridWeek");
  const [editingGame, setEditingGame] = useState(null);

  // ─── Couleur & logo d'un jeu ─────────────────────

  function getColor(game) {
    return gameSettings[game]?.color || DEFAULT_COLORS[game] || "#7c3aed";
  }

  function getLogo(game) {
    return gameSettings[game]?.logo || null;
  }

  function updateColor(game, color) {
    onGameSettingsChange({
      ...gameSettings,
      [game]: { ...gameSettings[game], color },
    });
  }

  function updateLogo(game, logo) {
    onGameSettingsChange({
      ...gameSettings,
      [game]: { ...gameSettings[game], logo },
    });
  }

  function handleLogoFile(game, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => updateLogo(game, e.target.result);
    reader.readAsDataURL(file);
  }

  // ─── Événements FullCalendar ─────────────────────

  const events = matches.map((m) => ({
    id:              m.id,
    title:           [m.myTeam, m.team ? `vs ${m.team}` : null].filter(Boolean).join(" ") || m.game,
    start:           m.date,
    end:             m.end || null,
    extendedProps:   m,
    backgroundColor: getColor(m.game),
    borderColor:     getColor(m.game),
  }));

  function handleEventDrop(info) {
    onUpdateMatch(info.event.id, {
      date: info.event.startStr,
      end:  info.event.endStr || null,
    });
  }

  function handleEventResize(info) {
    onUpdateMatch(info.event.id, {
      date: info.event.startStr,
      end:  info.event.endStr || null,
    });
  }

  // ─── Rendu personnalisé des événements ───────────

  function renderEvent(info) {
    const { game, myTeam, team } = info.event.extendedProps;
    const gameLogo  = getLogo(game);
    const teamLogo  = teamSettings[myTeam]?.logo || null;
    const isMonth   = info.view.type === "dayGridMonth";

    // Vue mois : affichage compact sur une ligne
    if (isMonth) {
      return (
        <div className="fce-compact">
          {gameLogo && <img src={gameLogo} className="fce-compact-logo" alt="" />}
          <span className="fce-compact-title">
            {myTeam || game || "Match"}
            {team ? ` vs ${team}` : ""}
          </span>
        </div>
      );
    }

    const isWeek = info.view.type === "timeGridWeek";

    // Vue semaine : logos uniquement
    if (isWeek) {
      return (
        <div className="fce-logos-only">
          {gameLogo && <img src={gameLogo} className="fce-logo-only" alt={game || ""} title={game || ""} />}
          {teamLogo && <img src={teamLogo} className="fce-logo-only" alt={myTeam || ""} title={myTeam || ""} />}
          {!gameLogo && !teamLogo && (
            <span className="fce-fallback">{myTeam || game || "Match"}</span>
          )}
        </div>
      );
    }

    // Vue jour : affichage structuré complet
    return (
      <div className="fce-wrap">

        {/* Ligne 1 : nom du jeu (centre) + logo du jeu (droite) */}
        <div className="fce-header">
          <span className="fce-game-name">{game || ""}</span>
          {gameLogo && (
            <img src={gameLogo} className="fce-game-logo" alt="" />
          )}
        </div>

        {/* Ligne 2 : nom de mon équipe */}
        {myTeam && (
          <span className="fce-myteam">{myTeam}</span>
        )}

        {/* Ligne 3 : logo de mon équipe */}
        {teamLogo && (
          <img src={teamLogo} className="fce-team-logo" alt="" />
        )}

        {/* Ligne 4 : équipe adverse */}
        {team && (
          <span className="fce-opponent">vs {team}</span>
        )}

      </div>
    );
  }

  // ─── Légende ─────────────────────────────────────

  const usedGames = [...new Set(matches.map((m) => m.game).filter(Boolean))];

  return (
    <>
      <div className="view-switcher">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            className={`view-btn ${view === v.key ? "active" : ""}`}
            onClick={() => setView(v.key)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <FullCalendar
        plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
        initialView={view}
        key={view}
        events={events}
        editable={true}
        eventClick={(info) => onEventClick(info.event.extendedProps)}
        eventDrop={handleEventDrop}
        eventResize={handleEventResize}
        eventContent={renderEvent}
        locale="fr"
        headerToolbar={{ left: "prev", center: "title", right: "next" }}
        allDaySlot={false}
        slotMinTime="00:00:00"
        slotMaxTime="24:00:00"
        height="auto"
        displayEventEnd={true}
        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
      />

      {usedGames.length > 0 && (
        <div className="legend">
          {usedGames.map((game) => (
            <div key={game} className="legend-group">

              {/* ── Ligne de légende cliquable ── */}
              <div
                className={`legend-item ${editingGame === game ? "legend-item--open" : ""}`}
                onClick={() => setEditingGame(editingGame === game ? null : game)}
              >
                {getLogo(game)
                  ? <img src={getLogo(game)} className="legend-logo-thumb" alt="" />
                  : <span className="legend-dot" style={{ background: getColor(game) }} />
                }
                <span className="legend-name" style={{ color: getColor(game) }}>{game}</span>
                <span className="legend-pencil">✏</span>
              </div>

              {/* ── Éditeur inline ── */}
              {editingGame === game && (
                <div className="legend-editor">

                  <div className="legend-editor-row">
                    <span>Couleur</span>
                    <input
                      type="color"
                      value={getColor(game)}
                      onChange={(e) => updateColor(game, e.target.value)}
                    />
                  </div>

                  <div className="legend-editor-row">
                    <span>Logo</span>
                    <div className="legend-logo-controls">
                      {getLogo(game) && (
                        <img src={getLogo(game)} className="legend-logo-preview" alt="logo" />
                      )}
                      <label className="btn-upload-small" title="Choisir un fichier">
                        📁
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => handleLogoFile(game, e.target.files[0])}
                        />
                      </label>
                      {getLogo(game) && (
                        <button
                          className="btn-remove-logo"
                          onClick={() => updateLogo(game, null)}
                          title="Supprimer le logo"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
