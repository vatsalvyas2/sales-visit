/**
 * OSRM Routing Service - Handles turn-by-turn navigation instructions
 */

const OSRM_API_BASE = 'https://router.project-osrm.org/route/v1';

/**
 * Fetch route with turn-by-turn instructions from OSRM
 * @param {Object} origin - {lat, lng}
 * @param {Object} destination - {lat, lng}
 * @param {string} mode - 'driving', 'bicycle', 'foot'
 * @returns {Promise<Object>} Route data with steps and geometry
 */
export async function getRouteWithInstructions(origin, destination, mode = 'driving') {
    try {
        const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
        // Map simplified modes to OSRM profiles
        const profile = mode === 'bike' ? 'bicycle' : mode;
        const url = `${OSRM_API_BASE}/${profile}/${coords}?steps=true&geometries=geojson&overview=full`;

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`OSRM API error: ${response.status}`);
        }

        const data = await response.json();

        if (!data.routes || data.routes.length === 0) {
            throw new Error('No route found');
        }

        const route = data.routes[0];

        // Extract maneuver steps
        const steps = route.legs[0].steps.map(step => ({
            instruction: step.maneuver.instruction,
            type: step.maneuver.type,
            modifier: step.maneuver.modifier,
            distance: step.distance,
            duration: step.duration,
            name: step.name || 'Unnamed Road',
            location: {
                lng: step.maneuver.location[0],
                lat: step.maneuver.location[1]
            }
        }));

        return {
            coordinates: route.geometry.coordinates.map(coord => [coord[1], coord[0]]), // Convert to [lat, lng]
            distance: route.distance,
            duration: route.duration,
            steps: steps
        };
    } catch (error) {
        console.error('Error fetching OSRM route:', error);
        throw error;
    }
}

/**
 * Get direction icon based on OSRM modifier
 * @param {string} modifier - OSRM step modifier
 * @returns {string} Icon name or emoji
 */
export function getDirectionIcon(modifier) {
    switch (modifier) {
        case 'left':
        case 'slight left':
        case 'sharp left':
            return 'arrow-up-left';
        case 'right':
        case 'slight right':
        case 'sharp right':
            return 'arrow-up-right';
        case 'uturn':
            return 'rotate-ccw';
        case 'straight':
            return 'arrow-up';
        default:
            return 'navigation';
    }
}
