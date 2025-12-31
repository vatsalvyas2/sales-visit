import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import SalesVisitMap from './components/SalesVisitMap';
import Planner from './components/Planner';
import Navbar from './components/Navbar';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Navbar />
        <Routes>
          <Route path="/" element={<SalesVisitMap />} />
          <Route path="/planner" element={<Planner />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

