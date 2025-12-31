import { Link, useLocation } from 'react-router-dom';
import { Map, Calendar, Menu, X } from 'lucide-react';
import { useState } from 'react';

const Navbar = () => {
    const location = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const isActive = (path) => location.pathname === path;

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <Link to="/" className="navbar-brand">
                    SalesProb
                </Link>

                {/* Mobile Menu Button */}
                <button
                    className="mobile-menu-btn"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                    {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>

                {/* Desktop Navigation */}
                <div className={`navbar-links ${isMenuOpen ? 'active' : ''}`}>
                    <Link
                        to="/"
                        className={`nav-link ${isActive('/') ? 'active' : ''}`}
                        onClick={() => setIsMenuOpen(false)}
                    >
                        <Map size={18} />
                        <span>Map View</span>
                    </Link>
                    <Link
                        to="/planner"
                        className={`nav-link ${isActive('/planner') ? 'active' : ''}`}
                        onClick={() => setIsMenuOpen(false)}
                    >
                        <Calendar size={18} />
                        <span>Smart Planner</span>
                    </Link>
                </div>
            </div>

            <style>{`
                .navbar {
                    background: white;
                    border-bottom: 1px solid var(--color-border);
                    position: sticky;
                    top: 0;
                    z-index: 1002;
                    height: 60px;
                }

                .navbar-container {
                    max-width: 1400px;
                    margin: 0 auto;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 0 1rem;
                }

                .navbar-brand {
                    font-size: 1.25rem;
                    font-weight: 800;
                    color: var(--color-primary);
                    text-decoration: none;
                    letter-spacing: -0.02em;
                }

                .navbar-links {
                    display: flex;
                    gap: 0.5rem;
                }

                .nav-link {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.5rem 1rem;
                    text-decoration: none;
                    color: var(--color-gray);
                    font-weight: 500;
                    font-size: 0.875rem;
                    border-radius: var(--radius-md);
                    transition: all 0.2s ease;
                }

                .nav-link:hover {
                    background: var(--color-gray-light);
                    color: var(--color-primary);
                }

                .nav-link.active {
                    background: var(--color-primary);
                    color: white;
                }

                .mobile-menu-btn {
                    display: none;
                    background: none;
                    border: none;
                    color: var(--color-primary);
                    cursor: pointer;
                }

                @media (max-width: 768px) {
                    .mobile-menu-btn {
                        display: block;
                    }

                    .navbar-links {
                        position: fixed;
                        top: 60px;
                        left: 0;
                        right: 0;
                        background: white;
                        flex-direction: column;
                        padding: 1rem;
                        border-bottom: 1px solid var(--color-border);
                        transform: translateY(-100%);
                        opacity: 0;
                        transition: all 0.3s ease;
                        pointer-events: none;
                        z-index: 1000;
                    }

                    .navbar-links.active {
                        transform: translateY(0);
                        opacity: 1;
                        pointer-events: auto;
                    }

                    .nav-link {
                        width: 100%;
                        padding: 1rem;
                    }
                }
            `}</style>
        </nav>
    );
};

export default Navbar;
