import React from 'react';
import {
    ArrowUp,
    ArrowUpLeft,
    ArrowUpRight,
    RotateCcw,
    Navigation,
    X,
    MapPin,
    Clock,
    Navigation2
} from 'lucide-react';

const NavigationPanel = ({
    instruction,
    distanceToTurn,
    totalDistance,
    totalDuration,
    nextRoadName,
    onExit
}) => {
    const getIcon = (modifier) => {
        switch (modifier?.toLowerCase()) {
            case 'left':
            case 'slight left':
            case 'sharp left':
                return <ArrowUpLeft size={32} />;
            case 'right':
            case 'slight right':
            case 'sharp right':
                return <ArrowUpRight size={32} />;
            case 'uturn':
                return <RotateCcw size={32} />;
            case 'straight':
                return <ArrowUp size={32} />;
            default:
                return <Navigation size={32} />;
        }
    };

    return (
        <div className="nav-panel">
            <div className="nav-main">
                <div className="nav-instruction-icon">
                    {getIcon(instruction?.modifier)}
                </div>
                <div className="nav-instruction-text">
                    <p className="nav-distance-next">In {distanceToTurn}</p>
                    <p className="nav-instruction-detail">
                        {instruction?.instruction || 'Follow route'}
                    </p>
                    {nextRoadName && <p className="nav-road-name">{nextRoadName}</p>}
                </div>
                <button className="nav-exit-btn" onClick={onExit} title="Exit Navigation">
                    <X size={24} />
                </button>
            </div>

            <div className="nav-footer">
                <div className="nav-stat">
                    <Navigation2 size={16} />
                    <span>{totalDistance}</span>
                </div>
                <div className="nav-stat">
                    <Clock size={16} />
                    <span>{totalDuration}</span>
                </div>
                <div className="nav-stat">
                    <MapPin size={16} />
                    <span>Destination</span>
                </div>
            </div>
            <div className="nav-progress-bar">
                <div className="nav-progress-fill"></div>
            </div>
        </div>
    );
};

export default NavigationPanel;
