import React from 'react';
import { CheckCircle, XCircle, Navigation, X, Phone, MapPin } from 'lucide-react';
import { formatDistance } from '../services/visitService';

const CustomerBottomSheet = ({
    customer,
    distance,
    visitStatus,
    onVisitAction,
    onStartNav,
    isActiveDestination,
    onClose
}) => {
    if (!customer) return null;

    return (
        <div className="customer-bottom-sheet">
            <div className="bottom-sheet-handle" onClick={onClose}></div>
            <button className="bottom-sheet-close" onClick={onClose}>
                <X size={20} />
            </button>

            <div className="bottom-sheet-content">
                <div className="sheet-header">
                    <h2>{customer.name}</h2>
                    {visitStatus && (
                        <span className={`status-badge ${visitStatus}`}>
                            {visitStatus === 'completed' ? (
                                <><CheckCircle size={14} /> Completed</>
                            ) : (
                                <><XCircle size={14} /> Skipped</>
                            )}
                        </span>
                    )}
                </div>

                <div className="sheet-details">
                    <p className="sheet-address">
                        <MapPin size={16} />
                        {customer.address}, {customer.city}
                    </p>
                    {customer.contact && (
                        <p className="sheet-contact">
                            <Phone size={16} />
                            {customer.contact}
                        </p>
                    )}
                    {distance !== undefined && (
                        <p className="sheet-distance">
                            <Navigation size={16} />
                            {formatDistance(distance)} away
                        </p>
                    )}
                </div>

                {!visitStatus && (
                    <div className="sheet-actions">
                        <button
                            className="btn btn-primary btn-large"
                            onClick={() => {
                                onStartNav();
                                onClose();
                            }}
                            disabled={isActiveDestination}
                        >
                            <Navigation size={18} />
                            {isActiveDestination ? 'Navigating...' : 'Start Navigation'}
                        </button>

                        <div className="action-row">
                            <button
                                className="btn btn-complete"
                                onClick={() => {
                                    onVisitAction(customer, 'completed');
                                    onClose();
                                }}
                            >
                                <CheckCircle size={18} />
                                Complete
                            </button>
                            <button
                                className="btn btn-skip"
                                onClick={() => {
                                    onVisitAction(customer, 'skipped');
                                    onClose();
                                }}
                            >
                                <XCircle size={18} />
                                Skip
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerBottomSheet;
