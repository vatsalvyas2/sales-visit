import React from 'react';
import { X, Receipt, Car, Bike, Check } from 'lucide-react';
import { formatDistance, formatCurrency, clearReimbursement } from '../services/visitService';

const ReimbursementModal = ({ summary, onClose, onClaimComplete }) => {
    if (!summary) return null;

    const handleClaim = () => {
        // In a real app, this would send data to a backend
        clearReimbursement();
        onClaimComplete();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="reimbursement-modal" onClick={e => e.stopPropagation()}>
                <button className="bottom-sheet-close" onClick={onClose}>
                    <X size={20} />
                </button>

                <h2>Claim Reimbursement</h2>

                <div className="reimbursement-summary">
                    <div className="summary-row">
                        <span className="summary-label">
                            <Car size={16} style={{ marginRight: '8px' }} />
                            Car Travel ({summary.carRate}/km)
                        </span>
                        <span className="summary-value">
                            {formatDistance(summary.carDistance)}
                        </span>
                    </div>
                    <div className="summary-row">
                        <span className="summary-label">Subtotal</span>
                        <span className="summary-value">
                            {formatCurrency(summary.carDistance * summary.carRate)}
                        </span>
                    </div>

                    <div className="summary-divider" style={{ height: '1px', background: '#eee', margin: '0.5rem 0' }}></div>

                    <div className="summary-row">
                        <span className="summary-label">
                            <Bike size={16} style={{ marginRight: '8px' }} />
                            Bike Travel ({summary.bikeRate}/km)
                        </span>
                        <span className="summary-value">
                            {formatDistance(summary.bikeDistance)}
                        </span>
                    </div>
                    <div className="summary-row">
                        <span className="summary-label">Subtotal</span>
                        <span className="summary-value">
                            {formatCurrency(summary.bikeDistance * summary.bikeRate)}
                        </span>
                    </div>

                    <div className="summary-row summary-total">
                        <span className="summary-label">Total Reimbursement</span>
                        <span className="summary-value">
                            {formatCurrency(summary.totalAmount)}
                        </span>
                    </div>
                </div>

                <button
                    className="btn btn-primary btn-large"
                    onClick={handleClaim}
                    style={{ width: '100%' }}
                    disabled={summary.totalAmount <= 0}
                >
                    <Receipt size={18} />
                    Submit Claim
                </button>

                {summary.totalAmount <= 0 && (
                    <p style={{ fontSize: '0.75rem', color: '#71717a', textAlign: 'center', marginTop: '1rem' }}>
                        No travel distance recorded yet today.
                    </p>
                )}
            </div>
        </div>
    );
};

export default ReimbursementModal;
