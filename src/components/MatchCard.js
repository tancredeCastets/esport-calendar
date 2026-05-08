class MatchCard extends HTMLElement {
  static get observedAttributes() {
    return ["match"];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const data = JSON.parse(this.getAttribute("match") || "{}");
    const { myTeam, team, tournament, game, date } = data;
    const d = date ? new Date(date) : null;
    const dateStr = d
      ? d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
      : "";
    const timeStr = d
      ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
      : "";

    const opponent = team ? `vs <span class="mc-team">${team}</span>` : "";

    this.innerHTML = `
      <div class="mc-card">
        <div class="mc-game">${game || "—"}</div>
        <div class="mc-matchup">
          <span class="mc-myteam">${myTeam || "Mon équipe"}</span>
          ${opponent ? `<span class="mc-sep"> · </span>${opponent}` : ""}
        </div>
        ${tournament ? `<div class="mc-tournament">${tournament}</div>` : ""}
        <div class="mc-date">${dateStr} · ${timeStr}</div>
      </div>
    `;
  }
}

if (!customElements.get("match-card")) {
  customElements.define("match-card", MatchCard);
}
