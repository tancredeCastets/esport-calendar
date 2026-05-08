import "./MatchCard.js";

export default function MatchDetail({ match, onClose, onDelete, onEdit }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Détail du match</h2>
        <match-card match={JSON.stringify(match)} />
        <div className="form-actions">
          <button className="btn-danger" onClick={() => { onDelete(match.id); onClose(); }}>
            Supprimer
          </button>
          <button className="btn-secondary" onClick={onClose}>
            Fermer
          </button>
          <button className="btn-primary" onClick={() => { onEdit(match); onClose(); }}>
            ✏ Modifier
          </button>
        </div>
      </div>
    </div>
  );
}
