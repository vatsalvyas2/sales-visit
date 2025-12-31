import { Target, History, Route, TrendingUp } from 'lucide-react';

function VisitControls({
    selectedRadius,
    onRadiusChange,
    nearbyCount,
    visits,
    showHistory,
    onToggleHistory,
    showRoute,
    onToggleRoute
}) {
    // Calculate stats from visits prop instead of localStorage
    const stats = {
        total: visits.length,
        completed: visits.filter(v => v.status === 'completed').length,
        skipped: visits.filter(v => v.status === 'skipped').length,
        today: visits.filter(v => {
            const visitDate = new Date(v.timestamp);
            const today = new Date();
            return visitDate.toDateString() === today.toDateString();
        }).length
    };

    const radiusOptions = [3, 5, 10, 15];

    return (
        <div className="visit-controls">
            <div className="controls-header">
                <h2>Sales Visit Manager</h2>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon completed">
                        <TrendingUp size={20} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Completed</p>
                        <p className="stat-value">{stats.completed}</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon nearby">
                        <Target size={20} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Nearby</p>
                        <p className="stat-value">{nearbyCount}</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon today">
                        <History size={20} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Today</p>
                        <p className="stat-value">{stats.today}</p>
                    </div>
                </div>
            </div>

            <div className="control-section">
                <label className="control-label">
                    <Target size={16} />
                    Detection Radius
                </label>
                <div className="radius-selector">
                    {radiusOptions.map((radius) => (
                        <button
                            key={radius}
                            className={`radius-btn ${selectedRadius === radius ? 'active' : ''}`}
                            onClick={() => onRadiusChange(radius)}
                        >
                            {radius} km
                        </button>
                    ))}
                </div>
            </div>

            <div className="control-actions">
                <button
                    className={`action-btn ${!showHistory && !showRoute ? 'active' : ''}`}
                    onClick={() => {
                        if (showHistory) onToggleHistory();
                        if (showRoute) onToggleRoute();
                    }}
                >
                    <Target size={18} />
                    Map
                </button>

                <button
                    className={`action-btn ${showHistory ? 'active' : ''}`}
                    onClick={onToggleHistory}
                >
                    <History size={18} />
                    History
                </button>

                <button
                    className={`action-btn ${showRoute ? 'active' : ''}`}
                    onClick={onToggleRoute}
                    disabled={stats.completed < 1}
                >
                    <Route size={18} />
                    Route
                </button>
            </div>
        </div>
    );
}

export default VisitControls;
