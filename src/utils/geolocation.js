/**
 * Geolocation utilities for getting and watching user's GPS position
 */

/**
 * Get current GPS position
 * @returns {Promise<Object>} Promise resolving to {lat, lng} or rejecting with error
 */
export function getCurrentPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported by your browser'));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                resolve({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy
                });
            },
            (error) => {
                let errorMessage = 'Unable to retrieve your location';

                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Location permission denied. Please enable location access in your browser settings.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Location information is unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Location request timed out.';
                        break;
                }

                reject(new Error(errorMessage));
            },
            {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 10000
            }
        );
    });
}

/**
 * Watch position for real-time tracking
 * @param {Function} onSuccess - Callback for successful position updates
 * @param {Function} onError - Callback for errors
 * @returns {number} Watch ID to use with clearWatch
 */
export function watchPosition(onSuccess, onError) {
    if (!navigator.geolocation) {
        onError(new Error('Geolocation is not supported by your browser'));
        return null;
    }

    return navigator.geolocation.watchPosition(
        (position) => {
            onSuccess({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                accuracy: position.coords.accuracy
            });
        },
        (error) => {
            let errorMessage = 'Unable to retrieve your location';

            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage = 'Location permission denied';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage = 'Location information is unavailable';
                    break;
                case error.TIMEOUT:
                    errorMessage = 'Location request timed out';
                    break;
            }

            onError(new Error(errorMessage));
        },
        {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 10000
        }
    );
}

/**
 * Stop watching position
 * @param {number} watchId - Watch ID returned from watchPosition
 */
export function clearWatch(watchId) {
    if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
    }
}

/**
 * Check if geolocation is supported
 * @returns {boolean} True if geolocation is supported
 */
export function isGeolocationSupported() {
    return 'geolocation' in navigator;
}

/**
 * Get fallback location (Mumbai center) for demo purposes
 * @returns {Object} Default location {lat, lng}
 */
export function getFallbackLocation() {
    return {
        lat: 28.6318,
        lng: 77.1363
    };
}
