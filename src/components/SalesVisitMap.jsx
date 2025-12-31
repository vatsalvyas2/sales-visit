import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { MapPin, Navigation, CheckCircle, XCircle, Clock, Car, Bike, Receipt, Locate } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import customersData from '../data/customersData.json';
import {
    findNearbyCustomers,
    saveVisit,
    getVisitHistory,
    formatDistance,
    calculateDistance,
    updateTraveledDistance,
    getReimbursementSummary,
    clearAllData
} from '../services/visitService';
import { getCurrentPosition, watchPosition, clearWatch } from '../utils/geolocation';
import CustomerMarker from './CustomerMarker';
import VisitControls from './VisitControls';
import VisitHistory from './VisitHistory';
import NavigationPanel from './NavigationPanel';
import CustomerBottomSheet from './CustomerBottomSheet';
import ReimbursementModal from './ReimbursementModal';
import { getRouteWithInstructions } from '../services/routingService';

// Fix Leaflet default marker icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon for current location
const currentLocationIcon = new L.Icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" fill="white" stroke="#000000" stroke-width="2"/>
      <circle cx="12" cy="10" r="3" fill="#000000"/>
    </svg>
  `),
    iconSize: [36, 36],
    iconAnchor: [18, 36],
});

// Component to handle zoom events and update radius
// eslint-disable-next-line react/prop-types
const ZoomHandler = ({ onZoomChange }) => {
    const map = useMapEvents({
        zoomend: () => {
            onZoomChange(map.getZoom());
        },
    });
    return null;
};

function SalesVisitMap() {
    const [currentLocation, setCurrentLocation] = useState(null);
    const [nearbyCustomers, setNearbyCustomers] = useState([]);
    const [selectedRadius, setSelectedRadius] = useState(5);
    const [visits, setVisits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showHistory, setShowHistory] = useState(false);
    const [showRoute, setShowRoute] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);
    const [navigationData, setNavigationData] = useState(null);
    const [activeDestination, setActiveDestination] = useState(null);
    const [loadingNav, setLoadingNav] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [transportMode, setTransportMode] = useState('driving'); // 'driving' or 'bike'
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
    const [prevLocation, setPrevLocation] = useState(null);
    const [showReimbursement, setShowReimbursement] = useState(false);
    const [map, setMap] = useState(null);

    // Track traveled distance
    useEffect(() => {
        if (currentLocation && prevLocation) {
            const dist = calculateDistance(
                prevLocation.lat,
                prevLocation.lng,
                currentLocation.lat,
                currentLocation.lng
            );

            // Only update if distance is significant (e.g. > 5m) to avoid GPS jitter
            if (dist > 0.005) {
                updateTraveledDistance(dist, transportMode);
            }
        }
        setPrevLocation(currentLocation);
    }, [currentLocation, transportMode]);

    // Handle window resize for mobile detection
    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Watch location in real-time
    useEffect(() => {
        let watchId = null;

        watchId = watchPosition(
            (position) => {
                setCurrentLocation(position);
                setLoading(false);
            },
            (err) => {
                console.error('Tracking error:', err);
                setError(err.message);
                if (!currentLocation) {
                    setCurrentLocation({ lat: 19.0760, lng: 72.8777 });
                    setLoading(false);
                }
            }
        );

        // Load visit history
        setVisits(getVisitHistory());

        return () => {
            if (watchId !== null) clearWatch(watchId);
        };
    }, []);

    // Update nearby customers when location or radius changes
    useEffect(() => {
        if (currentLocation) {
            const nearby = findNearbyCustomers(customersData, currentLocation, selectedRadius);
            setNearbyCustomers(nearby);
        }
    }, [currentLocation, selectedRadius]);

    const handleVisitAction = (customer, status) => {
        // Find distance from enriched nearbyCustomers list or recalculate
        let customerDistance = customer.distance;

        if (!customerDistance && currentLocation) {
            customerDistance = calculateDistance(
                currentLocation.lat,
                currentLocation.lng,
                customer.location.lat,
                customer.location.lng
            );
        }

        const visit = {
            customerId: customer.id,
            customerName: customer.name,
            status: status, // 'completed' or 'skipped'
            location: currentLocation,
            customerLocation: customer.location,
            distance: customerDistance || 0
        };

        // If completed, add the final leg to reimbursement tracking
        if (status === 'completed' && customerDistance > 0) {
            updateTraveledDistance(customerDistance, transportMode);
        }

        const savedVisit = saveVisit(visit);
        setVisits([...visits, savedVisit]);

        // Stop navigation if the completed customer was the active destination
        if (activeDestination?.id === customer.id) {
            handleExitNavigation();
        }
    };

    const getCustomerVisitStatus = (customerId) => {
        const customerVisits = visits.filter(v => v.customerId === customerId);
        if (customerVisits.length === 0) return null;

        // Get most recent visit
        const latestVisit = customerVisits.sort((a, b) =>
            new Date(b.timestamp) - new Date(a.timestamp)
        )[0];

        return latestVisit.status;
    };

    const handleResetAll = () => {
        if (window.confirm('Are you sure you want to reset all data? This will clear all visits and reimbursement history.')) {
            clearAllData();
            setVisits([]);
            setShowReimbursement(false);
            setNavigationData(null);
            setIsNavigating(false);
            setActiveDestination(null);
            setSelectedCustomer(null);
            setPrevLocation(null);
            alert('All data has been reset.');
        }
    };

    // Memoize route coordinates to prevent unnecessary recalculations
    const routeCoordinates = useMemo(() => {
        // Return empty array if current location is not yet available
        if (!currentLocation) return [];

        if (isNavigating && navigationData) {
            return navigationData.coordinates;
        }

        const completedVisits = visits
            .filter(v => v.status === 'completed')
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        if (completedVisits.length === 0) return [];

        // Start route from current location
        const coordinates = [[currentLocation.lat, currentLocation.lng]];

        // Add each visited customer location in chronological order
        completedVisits.forEach(v => {
            coordinates.push([v.customerLocation.lat, v.customerLocation.lng]);
        });

        return coordinates;
    }, [visits, currentLocation, isNavigating, navigationData]);

    const handleStartNavigation = (customer) => {
        setActiveDestination(customer);
        setIsNavigating(true);
        setLoadingNav(true);
        setShowRoute(false); // Hide the summary route during active nav

        getRouteWithInstructions(currentLocation, customer.location, transportMode)
            .then(data => {
                setNavigationData(data);
                setLoadingNav(false);
            })
            .catch(err => {
                console.error('Nav error:', err);
                setIsNavigating(false);
                setLoadingNav(false);
            });
    };

    const handleExitNavigation = () => {
        setIsNavigating(false);
        setNavigationData(null);
        setActiveDestination(null);
    };

    // Update navigation instructions based on live location
    const currentInstruction = useMemo(() => {
        if (!isNavigating || !navigationData || !currentLocation) return null;

        const currentStep = navigationData.steps[0]; // Simplified: always show next step
        const distanceToNext = calculateDistance(
            currentLocation.lat,
            currentLocation.lng,
            currentStep.location.lat,
            currentStep.location.lng
        );

        return {
            ...currentStep,
            distanceText: formatDistance(distanceToNext)
        };
    }, [isNavigating, navigationData, currentLocation]);

    // Handle Zoom Logic: Adjust radius based on zoom level
    const handleZoomChange = (zoom) => {
        let newRadius = 5;
        if (zoom >= 15) newRadius = 1;      // Very close: 1km
        else if (zoom >= 14) newRadius = 3;  // Close: 3km
        else if (zoom >= 13) newRadius = 5;  // Standard: 5km
        else if (zoom >= 11) newRadius = 10; // Zoomed out: 10km
        else if (zoom >= 10) newRadius = 20; // City view: 20km
        else newRadius = 50;                 // Region view: 50km

        setSelectedRadius(newRadius);
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner" style={{ borderTopColor: 'black', borderLeftColor: 'black' }}></div>
                <p>Getting your location...</p>
            </div>
        );
    }

    return (
        <div className="sales-visit-container">
            {error && (
                <div className="error-banner">
                    <Navigation size={20} />
                    <span>{error}</span>
                </div>
            )}

            {!isNavigating && (
                <div className="transport-selector">
                    <button
                        className={`transport-btn ${transportMode === 'driving' ? 'active' : ''}`}
                        onClick={() => setTransportMode('driving')}
                        title="Car Mode"
                    >
                        <Car size={18} />
                        <span>Car</span>
                    </button>
                    <button
                        className={`transport-btn ${transportMode === 'bike' ? 'active' : ''}`}
                        onClick={() => setTransportMode('bike')}
                        title="Bike Mode"
                    >
                        <Bike size={18} />
                        <span>Bike</span>
                    </button>
                </div>
            )}

            {isNavigating && navigationData && (
                <NavigationPanel
                    instruction={currentInstruction}
                    distanceToTurn={currentInstruction?.distanceText}
                    totalDistance={formatDistance(navigationData.distance / 1000)}
                    totalDuration={`${Math.round(navigationData.duration / 60)} min`}
                    nextRoadName={currentInstruction?.name}
                    onExit={handleExitNavigation}
                />
            )}

            {isMobile && selectedCustomer && (
                <CustomerBottomSheet
                    customer={selectedCustomer}
                    distance={nearbyCustomers.find(c => c.id === selectedCustomer.id)?.distance}
                    visitStatus={getCustomerVisitStatus(selectedCustomer.id)}
                    onVisitAction={handleVisitAction}
                    onStartNav={() => handleStartNavigation(selectedCustomer)}
                    isActiveDestination={activeDestination?.id === selectedCustomer.id}
                    onClose={() => setSelectedCustomer(null)}
                />
            )}

            {!selectedCustomer && !isNavigating && (
                <button
                    className="reimbursement-fab"
                    onClick={() => setShowReimbursement(true)}
                    title="Claim Reimbursement"
                >
                    <Receipt size={20} />
                    <span>Claim</span>
                </button>
            )}

            {showReimbursement && (
                <ReimbursementModal
                    summary={getReimbursementSummary()}
                    onClose={() => setShowReimbursement(false)}
                    onClaimComplete={() => {
                        setShowReimbursement(false);
                        alert('Claim submitted successfully!');
                    }}
                />
            )}

            <VisitControls
                selectedRadius={selectedRadius}
                onRadiusChange={setSelectedRadius}
                nearbyCount={nearbyCustomers.length}
                visits={visits}
                showHistory={showHistory}
                onToggleHistory={() => setShowHistory(!showHistory)}
                showRoute={showRoute}
                onToggleRoute={() => setShowRoute(!showRoute)}
            />

            <div className="map-wrapper">
                <MapContainer
                    center={[currentLocation.lat, currentLocation.lng]}
                    zoom={isNavigating ? 16 : 12}
                    className="map-container"
                    ref={setMap}
                >
                    <ZoomHandler onZoomChange={handleZoomChange} />

                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />



                    {/* Current location marker */}
                    <Marker
                        position={[currentLocation.lat, currentLocation.lng]}
                        icon={currentLocationIcon}
                    >
                        <Popup>
                            <div className="popup-content">
                                <h3>📍 Your Location</h3>
                                <p>Current position (Live Tracking)</p>
                            </div>
                        </Popup>
                    </Marker>

                    {/* Radius circle - Simplified for minimal theme */}
                    {!isNavigating && (
                        <Circle
                            center={[currentLocation.lat, currentLocation.lng]}
                            radius={selectedRadius * 1000}
                            pathOptions={{
                                color: '#000000',
                                fillColor: '#000000',
                                fillOpacity: 0.03,
                                weight: 1,
                                dashArray: '1, 4'
                            }}
                        />
                    )}

                    {/* Customer Markers with Clustering */}
                    <MarkerClusterGroup
                        chunkedLoading
                        maxClusterRadius={60}
                        spiderfyOnMaxZoom={true}
                    >
                        {customersData.map((customer) => {
                            const isNearby = nearbyCustomers.some(c => c.id === customer.id);
                            const visitStatus = getCustomerVisitStatus(customer.id);
                            const customerWithDistance = nearbyCustomers.find(c => c.id === customer.id);

                            return (
                                <CustomerMarker
                                    key={customer.id}
                                    customer={customer}
                                    isNearby={isNearby}
                                    visitStatus={visitStatus}
                                    distance={customerWithDistance?.distance}
                                    onVisitAction={handleVisitAction}
                                    isActiveDestination={activeDestination?.id === customer.id}
                                    onStartNav={() => handleStartNavigation(customer)}
                                    onSelect={() => isMobile && setSelectedCustomer(customer)}
                                    hidePopup={isMobile}
                                />
                            );
                        })}
                    </MarkerClusterGroup>

                    {/* Route visualization */}
                    {(showRoute || isNavigating) && routeCoordinates.length > 1 && (
                        <Polyline
                            key={`route-${routeCoordinates.length}-${isNavigating}`}
                            positions={routeCoordinates}
                            pathOptions={{
                                color: '#000000',
                                weight: isNavigating ? 6 : 2,
                                opacity: 1,
                                dashArray: isNavigating ? '0' : '5, 5'
                            }}
                        />
                    )}
                </MapContainer>

                {/* Recenter Control Overlay */}
                <div style={{ position: 'absolute', top: '80px', right: '10px', zIndex: 1000 }}>
                    <div className="leaflet-bar">
                        <a
                            href="#"
                            role="button"
                            title="Locate Me"
                            onClick={(e) => {
                                e.preventDefault();
                                if (currentLocation && map) {
                                    map.flyTo([currentLocation.lat, currentLocation.lng], 15);
                                }
                            }}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '34px',
                                height: '34px',
                                backgroundColor: 'white',
                                borderBottom: '1px solid #ccc',
                                color: 'black',
                                cursor: 'pointer',
                                textDecoration: 'none'
                            }}
                        >
                            <Locate size={18} />
                        </a>
                    </div>
                </div>
            </div>

            {showHistory && (
                <VisitHistory
                    visits={visits}
                    onClose={() => setShowHistory(false)}
                    onResetAll={handleResetAll}
                />
            )}
        </div>
    );
}

export default SalesVisitMap;
