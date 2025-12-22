import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  Tooltip,
  ResponsiveContainer,
  XAxis
} from 'recharts';
import {
  Activity, Signal, AlertTriangle,
  CheckCircle, XCircle, Radio,
  ArrowLeft, RefreshCw
} from 'lucide-react';
import MapView from './MapView';
import './App.css';

const API_BASE_URL = 'http://34.229.178.16:4000/api';


/* -------- KPI COLOR CONFIG -------- */
const KPI_COLORS = {
  call_drop_rate: '#ef4444',
  latency: '#f59e0b',
  packet_loss: '#f97316',
  active_users: '#3b82f6',
  network_availability: '#10b981',
  call_setup_success_rate: '#22c55e',
  average_throughput: '#06b6d4',
  spectrum_efficiency: '#8b5cf6'
};

function App() {
  const [viewMode, setViewMode] = useState('map');
  const [selectedStation, setSelectedStation] = useState(null);
  const [kpiData, setKpiData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [networkHealth, setNetworkHealth] = useState('healthy');
  const [isRefreshing, setIsRefreshing] = useState(false);

  /* -------- API -------- */
  const fetchStationKPIData = async (stationId) => {
    try {
      setLoading(true);
      setIsRefreshing(true);

      const res = await fetch(`${API_BASE_URL}/base-stations/${stationId}`);
      const data = await res.json();

      setKpiData({ network_kpis: data.kpis });
      setLastUpdate(new Date());
      setNetworkHealth('healthy');
    } catch {
      setNetworkHealth('critical');
    } finally {
      setLoading(false);
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  /* -------- MAP -------- */
  const handleStationSelect = (station) => {
    setSelectedStation(station);
    setViewMode('dashboard');
    fetchStationKPIData(station.id);
  };

  const handleBackToMap = () => {
    setViewMode('map');
    setSelectedStation(null);
    setKpiData(null);
  };

  /* -------- HELPERS -------- */
  const prepareTrendData = (trend = []) =>
    trend.map((v, i) => ({ time: i, value: v }));

  const getHealthIcon = () => {
    if (networkHealth === 'critical') return <XCircle />;
    if (networkHealth === 'warning') return <AlertTriangle />;
    return <CheckCircle />;
  };

  /* -------- RENDER -------- */
  if (viewMode === 'map') {
    return <MapView onStationSelect={handleStationSelect} />;
  }

  if (loading || !kpiData) {
    return <div className="loading-screen">Loading Dashboard…</div>;
  }

  return (
    <div className="App">
      {/* HEADER */}
      <header className="dashboard-header">
        <button onClick={handleBackToMap} className="back-to-map-btn">
          <ArrowLeft size={18} /> Back
        </button>

        <h1>{selectedStation?.name}</h1>

        <button
          onClick={() => fetchStationKPIData(selectedStation.id)}
          disabled={isRefreshing}
          className="refresh-btn"
        >
          <RefreshCw size={16} className={isRefreshing ? 'spinning' : ''} />
        </button>

        <span>{lastUpdate.toLocaleTimeString()}</span>
      </header>

      {/* HEALTH */}
      <div className={`health-banner ${networkHealth}`}>
        {getHealthIcon()}
        <span>{networkHealth.toUpperCase()}</span>
      </div>

      {/* KPI CARDS */}
      <div className="kpi-grid">
        {Object.entries(kpiData.network_kpis).map(([name, kpi]) => {
          const color = KPI_COLORS[name] || '#3b82f6';

          return (
            <div key={name} className="kpi-card">
              <h3>{name.replaceAll('_', ' ')}</h3>
              <p>{kpi.current} {kpi.unit}</p>

              <ResponsiveContainer width="100%" height={90}>
                <AreaChart data={prepareTrendData(kpi.trend)}>
                  <defs>
                    <linearGradient id={`grad-${name}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.6} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.05} />
                    </linearGradient>
                  </defs>

                  <XAxis hide dataKey="time" />

                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={color}
                    strokeWidth={2.5}
                    fill={`url(#grad-${name})`}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />

                  <Tooltip
                    contentStyle={{
                      background: '#020617',
                      borderRadius: 8,
                      border: `1px solid ${color}`,
                      color: '#fff'
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          );
        })}
      </div>

      <footer className="dashboard-footer">
        © 2024 Telecom KPI Monitoring System
      </footer>
    </div>
  );
}

export default App;
