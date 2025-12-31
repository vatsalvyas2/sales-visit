import { X, CheckCircle, XCircle, MapPin, Clock } from 'lucide-react';
import { formatDistance } from '../services/visitService';

function VisitHistory({ visits, onClose, onResetAll }) {
    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;

        return date.toLocaleDateString('en-IN', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const sortedVisits = [...visits].sort((a, b) =>
        new Date(b.timestamp) - new Date(a.timestamp)
    );

    return (
        <div className="visit-history-overlay">
            <div className="visit-history-panel">
                <div className="history-header">
                    <h3>📋 Visit History</h3>
                    <button className="close-btn" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="history-content">
                    {sortedVisits.length === 0 ? (
                        <div className="empty-state">
                            <MapPin size={48} />
                            <p>No visits recorded yet</p>
                            <span>Start visiting customers to see your history</span>
                        </div>
                    ) : (
                        <div className="history-timeline">
                            {sortedVisits.map((visit) => (
                                <div
                                    key={visit.id}
                                    className={`history-item ${visit.status}`}
                                >
                                    <div className="history-icon">
                                        {visit.status === 'completed' ? (
                                            <CheckCircle size={20} />
                                        ) : (
                                            <XCircle size={20} />
                                        )}
                                    </div>

                                    <div className="history-details">
                                        <div className="history-customer">
                                            <h4>{visit.customerName}</h4>
                                            <span className={`status-tag ${visit.status}`}>
                                                {visit.status}
                                            </span>
                                        </div>

                                        <div className="history-meta">
                                            <p className="history-time">
                                                <Clock size={14} />
                                                {formatTimestamp(visit.timestamp)}
                                            </p>
                                            {visit.distance && (
                                                <p className="history-distance">
                                                    <MapPin size={14} />
                                                    {formatDistance(visit.distance)}
                                                </p>
                                            )}
                                        </div>

                                        {visit.location && (
                                            <p className="history-coords">
                                                📍 {visit.location.lat.toFixed(4)}, {visit.location.lng.toFixed(4)}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="history-footer">
                    <p className="total-count">
                        Total Visits: <strong>{visits.length}</strong>
                    </p>
                    <button className="btn btn-reset-all" onClick={onResetAll}>
                        <X size={16} /> Reset All Data
                    </button>
                </div>
            </div>
        </div>
    );
}

export default VisitHistory;
