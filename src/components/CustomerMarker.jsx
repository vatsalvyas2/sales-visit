import { Marker, Popup } from 'react-leaflet';
import { MapPin, CheckCircle, XCircle, Navigation } from 'lucide-react';
import L from 'leaflet';
import { formatDistance } from '../services/visitService';

// Custom marker icons based on status
const createCustomIcon = (color, isNearby, status) => {
    const size = isNearby ? 36 : 28;

    // Minimalist Map Pin icons
    let html = '';

    if (status === 'completed') {
        html = `
            <div class="marker-wrapper">
                <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="black" stroke="white" stroke-width="1.5">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <path d="M9 11l2 2 4-4" stroke="white" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
            </div>
        `;
    } else if (status === 'skipped') {
        html = `
            <div class="marker-wrapper" style="opacity: 0.5">
                <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="white" stroke="#71717a" stroke-width="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3" fill="#71717a"></circle>
                </svg>
            </div>
        `;
    } else if (isNearby) {
        html = `
            <div class="marker-wrapper">
                <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="black" stroke="white" stroke-width="1.5">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3" fill="white"></circle>
                </svg>
            </div>
        `;
    } else {
        html = `
            <div class="marker-wrapper">
                <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="white" stroke="#e4e4e7" stroke-width="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3" fill="#e4e4e7"></circle>
                </svg>
            </div>
        `;
    }

    return new L.DivIcon({
        className: 'custom-marker',
        html: html,
        iconSize: [size, size],
        iconAnchor: [size / 2, size],
        popupAnchor: [0, -size]
    });
};

const getMarkerColor = (visitStatus, isNearby) => {
    if (visitStatus === 'completed') return '#000000';
    if (visitStatus === 'skipped') return '#71717a';
    if (isNearby) return '#000000';
    return '#e4e4e7';
};

function CustomerMarker({
    customer,
    isNearby,
    visitStatus,
    distance,
    onVisitAction,
    isActiveDestination,
    onStartNav,
    onSelect,
    hidePopup
}) {
    const markerColor = getMarkerColor(visitStatus, isNearby);
    const icon = createCustomIcon(markerColor, isNearby, visitStatus);

    return (
        <Marker
            position={[customer.location.lat, customer.location.lng]}
            icon={icon}
            eventHandlers={{
                click: onSelect
            }}
        >
            {!hidePopup && (
                <Popup className="customer-popup">
                    <div className="popup-content">
                        <div className="popup-header">
                            <h3>{customer.name}</h3>
                            {visitStatus && (
                                <span className={`status-badge ${visitStatus}`}>
                                    {visitStatus === 'completed' ? (
                                        <>
                                            <CheckCircle size={14} />
                                            Completed
                                        </>
                                    ) : (
                                        <>
                                            <XCircle size={14} />
                                            Skipped
                                        </>
                                    )}
                                </span>
                            )}
                        </div>

                        <div className="popup-details">
                            <p className="customer-id">ID: {customer.id}</p>
                            <p className="customer-address">
                                📍 {customer.address}
                            </p>
                            <p className="customer-location">
                                {customer.city}, {customer.state}
                            </p>
                            {customer.contact && (
                                <p className="customer-contact">
                                    📞 {customer.contact}
                                </p>
                            )}
                            {distance !== undefined && (
                                <p className="customer-distance">
                                    <Navigation size={14} />
                                    {formatDistance(distance)} away
                                </p>
                            )}
                        </div>

                        {isNearby && (
                            <div className="nearby-badge">
                                ⭐ Nearby Customer
                            </div>
                        )}

                        {!visitStatus && (
                            <div className="popup-actions vertical">
                                <button
                                    className="btn btn-primary"
                                    onClick={onStartNav}
                                    disabled={isActiveDestination}
                                >
                                    <Navigation size={16} />
                                    {isActiveDestination ? 'Navigating...' : 'Start Navigation'}
                                </button>
                                <div className="action-row">
                                    <button
                                        className="btn btn-complete"
                                        onClick={() => onVisitAction(customer, 'completed')}
                                    >
                                        <CheckCircle size={16} />
                                        Complete
                                    </button>
                                    <button
                                        className="btn btn-skip"
                                        onClick={() => onVisitAction(customer, 'skipped')}
                                    >
                                        <XCircle size={16} />
                                        Skip
                                    </button>
                                </div>
                            </div>
                        )}

                        {visitStatus && (
                            <div className="visit-completed-message">
                                ✓ Visit already recorded
                            </div>
                        )}
                    </div>
                </Popup>
            )}
        </Marker>
    );
}

export default CustomerMarker;
