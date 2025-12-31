/**
 * Visit Service - Handles visit tracking, distance calculations, and data persistence
 */

const VISIT_STORAGE_KEY = 'sales_visits';
const REIMBURSEMENT_STORAGE_KEY = 'reimbursement_data';
const RATES = {
    driving: 6,
    bike: 3
};

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lon1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lon2 - Longitude of point 2
 * @returns {number} Distance in kilometers
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance;
}

function toRad(degrees) {
    return degrees * (Math.PI / 180);
}

/**
 * Find customers within specified radius of current location
 * @param {Array} customers - Array of customer objects with location data
 * @param {Object} currentLocation - Current GPS location {lat, lng}
 * @param {number} radiusKm - Radius in kilometers
 * @returns {Array} Array of nearby customers with distance property
 */
export function findNearbyCustomers(customers, currentLocation, radiusKm = 5) {
    if (!currentLocation || !currentLocation.lat || !currentLocation.lng) {
        return [];
    }

    return customers
        .map(customer => ({
            ...customer,
            distance: calculateDistance(
                currentLocation.lat,
                currentLocation.lng,
                customer.location.lat,
                customer.location.lng
            )
        }))
        .filter(customer => customer.distance <= radiusKm)
        .sort((a, b) => a.distance - b.distance);
}

/**
 * Save visit to localStorage
 * @param {Object} visit - Visit object containing customer, status, location, timestamp
 */
export function saveVisit(visit) {
    const visits = getVisitHistory();
    const newVisit = {
        ...visit,
        timestamp: new Date().toISOString(),
        id: `visit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    visits.push(newVisit);
    localStorage.setItem(VISIT_STORAGE_KEY, JSON.stringify(visits));

    return newVisit;
}

/**
 * Get all visit history from localStorage
 * @returns {Array} Array of visit objects
 */
export function getVisitHistory() {
    try {
        const stored = localStorage.getItem(VISIT_STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('Error reading visit history:', error);
        return [];
    }
}

/**
 * Get visits for a specific customer
 * @param {string} customerId - Customer ID
 * @returns {Array} Array of visits for the customer
 */
export function getCustomerVisits(customerId) {
    const visits = getVisitHistory();
    return visits.filter(visit => visit.customerId === customerId);
}

/**
 * Get the last visit for a specific customer
 * @param {string} customerId
 * @returns {Object|null} Last visit object or null
 */
export function getLastVisit(customerId) {
    const visits = getCustomerVisits(customerId);
    if (visits.length === 0) return null;

    return visits.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
}

/**
 * Get visit statistics
 * @returns {Object} Statistics object with counts
 */
export function getVisitStats() {
    const visits = getVisitHistory();

    return {
        total: visits.length,
        completed: visits.filter(v => v.status === 'completed').length,
        skipped: visits.filter(v => v.status === 'skipped').length,
        today: visits.filter(v => {
            const visitDate = new Date(v.timestamp);
            const today = new Date();
            return visitDate.toDateString() === today.toDateString();
        }).length
    };
}

/**
 * Clear all visit history
 */
export function clearVisitHistory() {
    localStorage.removeItem(VISIT_STORAGE_KEY);
}

/**
 * Format distance for display
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Formatted distance string
 */
export function formatDistance(distanceKm) {
    if (distanceKm < 1) {
        return `${Math.round(distanceKm * 1000)} m`;
    }
    return `${distanceKm.toFixed(2)} km`;
}
/**
 * Update traveled distance for a specific transport mode
 * @param {number} distanceKm - Distance traveled in kilometers
 * @param {string} mode - 'driving' or 'bike'
 */
export function updateTraveledDistance(distanceKm, mode) {
    if (distanceKm <= 0) return;

    const data = getReimbursementData();
    const profile = mode === 'bike' ? 'bike' : 'driving';

    data[profile] = (data[profile] || 0) + distanceKm;
    localStorage.setItem(REIMBURSEMENT_STORAGE_KEY, JSON.stringify(data));
}

/**
 * Get reimbursement data from storage
 * @returns {Object} Data with distance per mode
 */
function getReimbursementData() {
    try {
        const stored = localStorage.getItem(REIMBURSEMENT_STORAGE_KEY);
        return stored ? JSON.parse(stored) : { driving: 0, bike: 0 };
    } catch (error) {
        return { driving: 0, bike: 0 };
    }
}

/**
 * Get summary of reimbursement
 * @returns {Object} Summary with distance, rates, and total amount
 */
export function getReimbursementSummary() {
    const data = getReimbursementData();
    const carAmount = data.driving * RATES.driving;
    const bikeAmount = data.bike * RATES.bike;

    return {
        carDistance: data.driving,
        bikeDistance: data.bike,
        carRate: RATES.driving,
        bikeRate: RATES.bike,
        totalAmount: carAmount + bikeAmount
    };
}

/**
 * Clear all local data (Visits and Reimbursement)
 */
export function clearAllData() {
    localStorage.removeItem(VISIT_STORAGE_KEY);
    localStorage.removeItem(REIMBURSEMENT_STORAGE_KEY);
}

/**
 * Clear reimbursement data
 */
export function clearReimbursement() {
    localStorage.removeItem(REIMBURSEMENT_STORAGE_KEY);
}

/**
 * Format currency for display
 * @param {number} amount - Amount in RS
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount) {
    return `₹${amount.toFixed(2)}`;
}

const PLAN_STORAGE_KEY = 'daily_plan';

/**
 * Save daily plan
 * @param {Object} plan - { date, customers, routeStats }
 */
export function saveDailyPlan(plan) {
    localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
}

/**
 * Get daily plan
 * @returns {Object|null}
 */
export function getDailyPlan() {
    try {
        const stored = localStorage.getItem(PLAN_STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    } catch (error) {
        return null;
    }
}
