import { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { Search, MapPin, Plus, Trash2, Navigation, Filter, Check, MoreVertical } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import customersData from '../data/customersData.json';
import { getLastVisit, calculateDistance, formatDistance } from '../services/visitService';
import { getRouteWithInstructions } from '../services/routingService';
import { getCurrentPosition } from '../utils/geolocation';

// Custom Icons
// Custom Icons using inline map SVG
const createIcon = (color) => new L.Icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="36" height="36">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke="white" stroke-width="1.5"/>
      <circle cx="12" cy="9" r="3" fill="white"/>
    </svg>`),
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
});

const icons = {
    suggested: createIcon('#3b82f6'), // Blue
    selected: createIcon('#22c55e'), // Green
    default: createIcon('#9ca3af'),   // Gray
    current: createIcon('#ef4444')    // Red
};

const Planner = () => {
    // State
    const [currentLocation, setCurrentLocation] = useState(null);
    const [selectedCustomers, setSelectedCustomers] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [generatedRoute, setGeneratedRoute] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [activeTab, setActiveTab] = useState('suggestions'); // 'suggestions' | 'manual' | 'route'

    // Filters
    const [filters, setFilters] = useState({
        notVisited15: true,
        noOrders: false,
        highPriority: false
    });

    // Enriched Data (Mocking missing fields for demonstration)
    const enrichedCustomers = useMemo(() => {
        return customersData.map(customer => {
            const lastVisit = getLastVisit(customer.id);
            const daysSinceVisit = lastVisit
                ? Math.floor((new Date() - new Date(lastVisit.timestamp)) / (1000 * 60 * 60 * 24))
                : 999; // 999 days if never visited

            // Deterministic mock data based on ID
            const idNum = parseInt(customer.id.replace(/\D/g, '')) || 0;
            const hasRecentOrder = idNum % 3 !== 0; // Every 3rd customer has NO orders
            const isHighPriority = idNum % 4 === 0; // Every 4th customer is High Priority

            return {
                ...customer,
                lastVisitDate: lastVisit ? lastVisit.timestamp : null,
                daysSinceVisit,
                hasRecentOrder,
                isHighPriority,
                priorityScore: (daysSinceVisit > 15 ? 2 : 0) + (!hasRecentOrder ? 3 : 0) + (isHighPriority ? 5 : 0)
            };
        });
    }, []);

    // Filter Logic
    const suggestions = useMemo(() => {
        return enrichedCustomers.filter(c => {
            // Exclude already selected
            if (selectedCustomers.find(sc => sc.id === c.id)) return false;

            let matches = false;
            if (filters.notVisited15 && c.daysSinceVisit > 15) matches = true;
            if (filters.noOrders && !c.hasRecentOrder) matches = true;
            if (filters.highPriority && c.isHighPriority) matches = true;

            // If no filters are active, show none or all? 
            // Let's show high priority score if no specific filter
            if (!filters.notVisited15 && !filters.noOrders && !filters.highPriority) {
                return c.priorityScore > 3;
            }

            return matches;
        }).sort((a, b) => b.priorityScore - a.priorityScore);
    }, [enrichedCustomers, selectedCustomers, filters]);

    // Search Logic
    const searchResults = useMemo(() => {
        if (!searchQuery) return [];
        const query = searchQuery.toLowerCase();
        return enrichedCustomers.filter(c =>
            !selectedCustomers.find(sc => sc.id === c.id) &&
            (c.name.toLowerCase().includes(query) ||
                c.city.toLowerCase().includes(query) ||
                c.address.toLowerCase().includes(query))
        );
    }, [enrichedCustomers, searchQuery, selectedCustomers]);

    // Load Location
    useEffect(() => {
        getCurrentPosition()
            .then(pos => setCurrentLocation(pos))
            .catch(err => {
                console.warn("Using fallback location", err);
                setCurrentLocation({ lat: 28.6139, lng: 77.2090 }); // Default Delhi
            });
    }, []);

    // Handlers
    const addToRoute = (customer) => {
        setSelectedCustomers([...selectedCustomers, customer]);
    };

    const removeFromRoute = (customerId) => {
        setSelectedCustomers(selectedCustomers.filter(c => c.id !== customerId));
        // Reset generated route if selection changes
        setGeneratedRoute(null);
    };

    const handleGenerateRoute = async () => {
        if (selectedCustomers.length === 0) return;
        setIsGenerating(true);
        setActiveTab('route');

        try {
            // Sort customers by nearest neighbor (Simple tsp-like heuristic)
            // Start from current location
            let start = currentLocation || { lat: 28.6139, lng: 77.2090 };
            let toVisit = [...selectedCustomers];
            let ordered = [];
            let current = start;

            while (toVisit.length > 0) {
                // Find nearest
                let nearestIdx = -1;
                let minDist = Infinity;

                for (let i = 0; i < toVisit.length; i++) {
                    const d = calculateDistance(current.lat, current.lng, toVisit[i].location.lat, toVisit[i].location.lng);
                    if (d < minDist) {
                        minDist = d;
                        nearestIdx = i;
                    }
                }

                // Add to ordered
                ordered.push(toVisit[nearestIdx]);
                current = toVisit[nearestIdx].location;
                toVisit.splice(nearestIdx, 1);
            }

            // TODO: In a real app, we'd query the OSRM service for the full polyline
            // For now, we'll draw straight lines between optimized points
            // Or emulate the service response structure if we want to be fancy

            // Calculate total distance
            let totalDist = 0;
            let prev = start;
            ordered.forEach(c => {
                totalDist += calculateDistance(prev.lat, prev.lng, c.location.lat, c.location.lng);
                prev = c.location;
            });

            setGeneratedRoute({
                customers: ordered,
                totalDistance: totalDist,
                totalTime: (totalDist / 30) * 60, // Approx 30km/h avg speed
                coordinates: [
                    [start.lat, start.lng],
                    ...ordered.map(c => [c.location.lat, c.location.lng])
                ]
            });

        } catch (error) {
            console.error(error);
            alert("Failed to generate route");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="planner-container">
            {/* Sidebar */}
            <div className="planner-sidebar">
                <div className="sidebar-header">
                    <h2>Smart Planner</h2>
                    <div className="tabs">
                        <button
                            className={`tab ${activeTab === 'suggestions' ? 'active' : ''}`}
                            onClick={() => setActiveTab('suggestions')}
                        >
                            Suggestions
                        </button>
                        <button
                            className={`tab ${activeTab === 'manual' ? 'active' : ''}`}
                            onClick={() => setActiveTab('manual')}
                        >
                            Manual
                        </button>
                        <button
                            className={`tab ${activeTab === 'route' ? 'active' : ''}`}
                            onClick={() => setActiveTab('route')}
                            disabled={selectedCustomers.length === 0}
                        >
                            Route ({selectedCustomers.length})
                        </button>
                    </div>
                </div>

                <div className="sidebar-content">
                    {/* Suggestions Tab */}
                    {activeTab === 'suggestions' && (
                        <div className="suggestions-view">
                            <div className="filters">
                                <label className={`filter-chip ${filters.notVisited15 ? 'active' : ''}`}>
                                    <input
                                        type="checkbox"
                                        checked={filters.notVisited15}
                                        onChange={() => setFilters({ ...filters, notVisited15: !filters.notVisited15 })}
                                    />
                                    Not Visited &gt; 15 Days
                                </label>
                                <label className={`filter-chip ${filters.noOrders ? 'active' : ''}`}>
                                    <input
                                        type="checkbox"
                                        checked={filters.noOrders}
                                        onChange={() => setFilters({ ...filters, noOrders: !filters.noOrders })}
                                    />
                                    Low Orders
                                </label>
                                <label className={`filter-chip ${filters.highPriority ? 'active' : ''}`}>
                                    <input
                                        type="checkbox"
                                        checked={filters.highPriority}
                                        onChange={() => setFilters({ ...filters, highPriority: !filters.highPriority })}
                                    />
                                    High Priority
                                </label>
                            </div>

                            <div className="customer-list">
                                {suggestions.length === 0 ? (
                                    <p className="empty-msg">No suggestions match your filters.</p>
                                ) : (
                                    suggestions.map(c => (
                                        <div key={c.id} className="customer-card">
                                            <div className="card-info">
                                                <h4>{c.name}</h4>
                                                <p>{c.address}, {c.city}</p>
                                                <div className="tags">
                                                    {c.daysSinceVisit > 15 && <span className="tag warning">Long time no visit</span>}
                                                    {c.isHighPriority && <span className="tag urgent">High Priority</span>}
                                                </div>
                                            </div>
                                            <button className="add-btn" onClick={() => addToRoute(c)}>
                                                <Plus size={18} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {/* Manual Search Tab */}
                    {activeTab === 'manual' && (
                        <div className="manual-view">
                            <div className="search-box">
                                <Search size={18} className="search-icon" />
                                <input
                                    type="text"
                                    placeholder="Search name, city..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            <div className="customer-list">
                                {searchQuery && searchResults.length === 0 && (
                                    <p className="empty-msg">No customers found.</p>
                                )}
                                {(!searchQuery ? enrichedCustomers.filter(c => !selectedCustomers.find(sc => sc.id === c.id)).slice(0, 10) : searchResults).map(c => (
                                    <div key={c.id} className="customer-card">
                                        <div className="card-info">
                                            <h4>{c.name}</h4>
                                            <p>{c.address}, {c.city}</p>
                                        </div>
                                        <button className="add-btn" onClick={() => addToRoute(c)}>
                                            <Plus size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Route Tab */}
                    {activeTab === 'route' && (
                        <div className="route-view">
                            <div className="selected-header">
                                <h3>Selected Customers ({selectedCustomers.length})</h3>
                                {generatedRoute ? (
                                    <div className="route-stats">
                                        <span>Total Distance: {formatDistance(generatedRoute.totalDistance)}</span>
                                        <span>Est. Time: {Math.round(generatedRoute.totalTime)} mins</span>
                                        <button
                                            className="save-plan-btn"
                                            onClick={() => {
                                                import('../services/visitService').then(({ saveDailyPlan }) => {
                                                    saveDailyPlan({
                                                        date: new Date().toISOString(),
                                                        customers: generatedRoute.customers,
                                                        stats: {
                                                            distance: generatedRoute.totalDistance,
                                                            time: generatedRoute.totalTime
                                                        }
                                                    });
                                                    alert('Daily plan saved successfully!');
                                                });
                                            }}
                                        >
                                            Save Daily Plan
                                        </button>
                                    </div>
                                ) : (
                                    <button className="generate-btn" onClick={handleGenerateRoute} disabled={isGenerating}>
                                        {isGenerating ? 'Optimizing...' : 'Generate Optimized Route'}
                                    </button>
                                )}
                            </div>

                            <div className="route-list">
                                {(generatedRoute ? generatedRoute.customers : selectedCustomers).map((c, i) => (
                                    <div key={c.id} className="route-item">
                                        <div className="step-number">{i + 1}</div>
                                        <div className="route-info">
                                            <h4>{c.name}</h4>
                                            <p>{c.address}</p>
                                        </div>
                                        {!generatedRoute && (
                                            <button className="remove-btn" onClick={() => removeFromRoute(c.id)}>
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Map Area */}
            <div className="planner-map">
                {currentLocation ? (
                    <MapContainer
                        center={[currentLocation.lat, currentLocation.lng]}
                        zoom={11}
                        style={{ width: '100%', height: '100%' }}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {/* Current Location */}
                        <Marker position={[currentLocation.lat, currentLocation.lng]} icon={icons.current}>
                            <Popup>Start Location</Popup>
                        </Marker>

                        {/* All Customers (Visual Context) */}
                        {enrichedCustomers.map(c => {
                            const isSelected = selectedCustomers.find(sc => sc.id === c.id);
                            const isSuggested = suggestions.find(s => s.id === c.id);

                            let icon = icons.default;
                            if (isSelected) icon = icons.selected;
                            else if (isSuggested) icon = icons.suggested;
                            else if (activeTab === 'manual') icon = icons.default;
                            else return null; // Hide irrelevant on suggestion tab to reduce clutter? Or keep gray?

                            return (
                                <Marker key={c.id} position={[c.location.lat, c.location.lng]} icon={icon}>
                                    <Popup>
                                        <div className="map-popup">
                                            <h4>{c.name}</h4>
                                            {!isSelected ? (
                                                <button onClick={() => addToRoute(c)}>Add to Route</button>
                                            ) : (
                                                <span className="badge">Selected</span>
                                            )}
                                        </div>
                                    </Popup>
                                </Marker>
                            );
                        })}

                        {/* Route Line */}
                        {generatedRoute && (
                            <Polyline
                                positions={generatedRoute.coordinates}
                                color="blue"
                                weight={5}
                                dashArray="10, 10"
                            />
                        )}

                    </MapContainer>
                ) : (
                    <div className="loading-map">Loading Map...</div>
                )}
            </div>

            <style>{`
                .planner-container {
                    display: flex;
                    height: calc(100vh - 60px); /* Height minus navbar */
                    overflow: hidden;
                }

                .planner-sidebar {
                    width: 400px;
                    background: white;
                    border-right: 1px solid var(--color-border);
                    display: flex;
                    flex-direction: column;
                    flex-shrink: 0;
                    z-index: 1001; /* Above map */
                }

                .planner-map {
                    flex: 1;
                    height: 100%;
                    z-index: 1;
                }

                .sidebar-header {
                    padding: 1.5rem;
                    border-bottom: 1px solid var(--color-border);
                    background: #fcfcfc;
                }

                .sidebar-header h2 {
                    margin-bottom: 1rem;
                    font-size: 1.25rem;
                }

                .tabs {
                    display: flex;
                    gap: 0.5rem;
                    background: #eee;
                    padding: 0.25rem;
                    border-radius: 8px;
                }

                .tab {
                    flex: 1;
                    padding: 0.5rem;
                    border: none;
                    background: transparent;
                    font-size: 0.875rem;
                    font-weight: 600;
                    color: #666;
                    cursor: pointer;
                    border-radius: 6px;
                }

                .tab.active {
                    background: white;
                    color: black;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }

                .sidebar-content {
                    flex: 1;
                    overflow-y: auto;
                    padding: 1rem;
                    background: #f9f9f9;
                }

                .filters {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                    margin-bottom: 1rem;
                }

                .filter-chip {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.375rem 0.75rem;
                    background: white;
                    border: 1px solid #ddd;
                    border-radius: 20px;
                    font-size: 0.75rem;
                    cursor: pointer;
                    user-select: none;
                }

                .filter-chip.active {
                    background: #e0e7ff;
                    border-color: #6366f1;
                    color: #4338ca;
                }

                .customer-card, .route-item {
                    background: white;
                    padding: 1rem;
                    border-radius: 8px;
                    border: 1px solid #eee;
                    margin-bottom: 0.75rem;
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }

                .card-info, .route-info {
                    flex: 1;
                }

                .card-info h4, .route-info h4 {
                    font-size: 1rem;
                    margin-bottom: 0.25rem;
                }

                .card-info p, .route-info p {
                    font-size: 0.8rem;
                    color: #666;
                }

                .add-btn {
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    border: 1px solid #ddd;
                    background: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    color: #666;
                }
                
                .add-btn:hover {
                    background: #f0fdf4;
                    color: #16a34a;
                    border-color: #16a34a;
                }

                .tags {
                    margin-top: 0.5rem;
                    display: flex;
                    gap: 0.5rem;
                }

                .tag {
                    font-size: 0.7rem;
                    padding: 0.125rem 0.375rem;
                    border-radius: 4px;
                    font-weight: 600;
                }

                .tag.warning { background: #fee2e2; color: #b91c1c; }
                .tag.urgent { background: #fef3c7; color: #b45309; }

                .search-box {
                    display: flex;
                    align-items: center;
                    background: white;
                    border: 1px solid #ddd;
                    padding: 0.75rem;
                    border-radius: 8px;
                    margin-bottom: 1rem;
                    gap: 0.5rem;
                }

                .search-box input {
                    border: none;
                    outline: none;
                    flex: 1;
                    font-size: 0.9rem;
                }

                .route-stats {
                    background: #f0fdf4;
                    padding: 0.75rem;
                    border-radius: 6px;
                    margin-top: 0.5rem;
                    font-size: 0.85rem;
                    display: flex;
                    flex-direction: column;
                    gap: 0.25rem;
                    color: #166534;
                    border: 1px solid #bbf7d0;
                }

                .generate-btn {
                    width: 100%;
                    padding: 0.75rem;
                    background: black;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-weight: 600;
                    margin-top: 0.5rem;
                    cursor: pointer;
                }

                .generate-btn:disabled {
                    background: #ccc;
                }

                .step-number {
                    width: 24px;
                    height: 24px;
                    background: black;
                    color: white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.75rem;
                    font-weight: bold;
                }

                .remove-btn {
                    border: none;
                    background: none;
                    color: #ef4444;
                    cursor: pointer;
                    padding: 0.25rem;
                }
                
                .map-popup h4 { font-size: 1rem; margin-bottom: 0.5rem; }
                .map-popup button { margin-top: 0.5rem; cursor: pointer; }

                @media (max-width: 768px) {
                    .planner-container {
                        flex-direction: column;
                        height: calc(100vh - 60px);
                        overflow: hidden;
                    }
                    .planner-sidebar {
                        width: 100%;
                        height: 50%;
                        max-height: 50%;
                        border-right: none;
                        border-bottom: 1px solid var(--color-border);
                    }
                    .planner-map {
                        width: 100%;
                        height: 50%;
                        flex: 1;
                    }
                }

                .save-plan-btn {
                    margin-top: 0.5rem;
                    padding: 0.5rem;
                    background: #166534;
                    color: white;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 0.8rem;
                    font-weight: 600;
                }
                .save-plan-btn:hover {
                    background: #14532d;
                }
            `}</style>
        </div>
    );
};

export default Planner;
