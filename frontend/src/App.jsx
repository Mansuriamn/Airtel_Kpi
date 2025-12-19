import React, { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Activity, Signal, Users, Zap, AlertTriangle, TrendingUp, TrendingDown, Wifi, RefreshCw, Server, Globe, AlertCircle, CheckCircle, XCircle, Radio, ArrowLeft } from 'lucide-react';
import MapView from './MapView';
import './App.css';

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [viewMode, setViewMode] = useState('map'); // 'map' or 'dashboard'
  const [selectedStation, setSelectedStation] = useState(null);
  const [kpiData, setKpiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [connectionStatus, setConnectionStatus] = useState('connected');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [detectedIssues, setDetectedIssues] = useState([]);
  const [networkHealth, setNetworkHealth] = useState('healthy');

  const handleStationSelect = (station) => {
    setSelectedStation(station);
    setViewMode('dashboard');
    setLoading(true);
    fetchStationKPIData(station.id);
  };

  const handleBackToMap = () => {
    setViewMode('map');
    setSelectedStation(null);
  };

  const fetchStationKPIData = async (stationId) => {
    try {
      setConnectionStatus('fetching');
      setIsRefreshing(true);
      const response = await fetch(`${API_BASE_URL}/base-stations/${stationId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch station data');
      }
      
      const data = await response.json();
      
      // Create full data structure for dashboard
      const fullData = {
        network_kpis: data.kpis,
        regional_performance: [],
        alerts: []
      };
      
      // Run intelligent issue detection
      const issues = detectNetworkIssues(fullData);
      setDetectedIssues(issues);
      setNetworkHealth(calculateNetworkHealth(issues));
      
      setKpiData(fullData);
      setLoading(false);
      setConnectionStatus('connected');
      setLastUpdate(new Date());
      
      setTimeout(() => setIsRefreshing(false), 500);
    } catch (error) {
      console.error('Error fetching station KPI data:', error);
      setConnectionStatus('error');
      setIsRefreshing(false);
    }
  };

  // Intelligent Issue Detection Engine
  const detectNetworkIssues = (data) => {
    const issues = [];
    const kpis = data.network_kpis;

    // Issue 1: High Packet Loss + Low Throughput = Network Congestion
    if (kpis.packet_loss.current > 0.5 && kpis.average_throughput.current < 35) {
      issues.push({
        severity: 'critical',
        title: 'Network Congestion Detected',
        description: `Packet loss at ${kpis.packet_loss.current}% with low throughput (${kpis.average_throughput.current} Mbps)`,
        recommendation: 'Consider load balancing or capacity upgrade',
        icon: Radio
      });
    }

    // Issue 2: High Call Drop Rate + Low Success Rate = Tower Issue
    if (kpis.call_drop_rate.current > 1.5 && kpis.call_setup_success_rate.current < 97) {
      issues.push({
        severity: 'critical',
        title: 'Possible Tower Failure',
        description: `Call drop rate: ${kpis.call_drop_rate.current}%, Setup success: ${kpis.call_setup_success_rate.current}%`,
        recommendation: 'Check base station equipment and signal coverage',
        icon: Signal
      });
    }

    // Issue 3: High Latency = Network Delay
    if (kpis.latency.current > 50) {
      issues.push({
        severity: kpis.latency.current > 100 ? 'critical' : 'warning',
        title: 'High Network Latency',
        description: `Current latency: ${kpis.latency.current}ms (Threshold: 50ms)`,
        recommendation: 'Investigate routing paths and network optimization',
        icon: Activity
      });
    }

    // Issue 4: Low Network Availability = Service Degradation
    if (kpis.network_availability.current < 99.5) {
      issues.push({
        severity: 'warning',
        title: 'Network Availability Below Target',
        description: `Availability: ${kpis.network_availability.current}% (Target: 99.5%+)`,
        recommendation: 'Review recent outages and implement redundancy',
        icon: Wifi
      });
    }

    // Issue 5: Low Spectrum Efficiency = Resource Underutilization
    if (kpis.spectrum_efficiency.current < 2.2) {
      issues.push({
        severity: 'info',
        title: 'Low Spectrum Efficiency',
        description: `Current efficiency: ${kpis.spectrum_efficiency.current} bps/Hz`,
        recommendation: 'Optimize frequency allocation and MIMO configuration',
        icon: Zap
      });
    }

    // Issue 6: High User Load + Performance Degradation
    if (kpis.active_users.current > 180000 && kpis.average_throughput.current < 40) {
      issues.push({
        severity: 'warning',
        title: 'Capacity Threshold Approaching',
        description: `${kpis.active_users.current.toLocaleString()} active users with degraded throughput`,
        recommendation: 'Prepare for capacity expansion',
        icon: Users
      });
    }

    // Issue 7: Regional Performance Issues
    const poorRegions = data.regional_performance.filter(
      r => r.call_drop_rate > 1.3 || r.availability < 99.5
    );
    if (poorRegions.length > 0) {
      issues.push({
        severity: 'warning',
        title: 'Regional Performance Issues',
        description: `${poorRegions.length} region(s) showing degraded performance: ${poorRegions.map(r => r.region).join(', ')}`,
        recommendation: 'Deploy regional troubleshooting team',
        icon: Globe
      });
    }

    return issues;
  };

  // Calculate overall network health
  const calculateNetworkHealth = (issues) => {
    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const warningCount = issues.filter(i => i.severity === 'warning').length;

    if (criticalCount > 0) return 'critical';
    if (warningCount > 1) return 'degraded';
    if (warningCount === 1) return 'warning';
    return 'healthy';
  };

  const fetchKPIData = async () => {
    try {
      setConnectionStatus('fetching');
      setIsRefreshing(true);
      const response = await fetch(`${API_BASE_URL}/kpis`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch data');
      }
      
      const data = await response.json();
      
      // Run intelligent issue detection
      const issues = detectNetworkIssues(data);
      setDetectedIssues(issues);
      setNetworkHealth(calculateNetworkHealth(issues));
      
      setKpiData(data);
      setLoading(false);
      setConnectionStatus('connected');
      setLastUpdate(new Date());
      
      setTimeout(() => setIsRefreshing(false), 500);
    } catch (error) {
      console.error('Error fetching KPI data:', error);
      setConnectionStatus('error');
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'dashboard' && selectedStation) {
      fetchStationKPIData(selectedStation.id);
      const interval = setInterval(() => fetchStationKPIData(selectedStation.id), 4000);
      return () => clearInterval(interval);
    }
  }, [viewMode, selectedStation]);

  // Enhanced threshold-based status evaluation
  const evaluateKPIStatus = (kpiName, value, threshold) => {
    const lowerIsBetter = ['call_drop_rate', 'latency', 'packet_loss'];
    
    if (lowerIsBetter.includes(kpiName)) {
      // For metrics where lower is better
      if (value <= threshold * 0.5) return { status: 'excellent', color: '#10b981', label: '🟢 Excellent' };
      if (value <= threshold * 0.75) return { status: 'good', color: '#3b82f6', label: '🟢 Good' };
      if (value <= threshold) return { status: 'warning', color: '#f59e0b', label: '🟡 Warning' };
      return { status: 'critical', color: '#ef4444', label: '🔴 Critical' };
    } else {
      // For metrics where higher is better
      if (value >= threshold * 1.05) return { status: 'excellent', color: '#10b981', label: '🟢 Excellent' };
      if (value >= threshold) return { status: 'good', color: '#3b82f6', label: '🟢 Good' };
      if (value >= threshold * 0.95) return { status: 'warning', color: '#f59e0b', label: '🟡 Warning' };
      return { status: 'critical', color: '#ef4444', label: '🔴 Critical' };
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      excellent: { primary: '#10b981', gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
      good: { primary: '#3b82f6', gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' },
      warning: { primary: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' },
      critical: { primary: '#ef4444', gradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }
    };
    return colors[status] || colors.good;
  };

  const getKPIIcon = (kpiName) => {
    const iconMap = {
      call_drop_rate: AlertTriangle,
      call_setup_success_rate: Signal,
      network_availability: Wifi,
      average_throughput: TrendingUp,
      latency: Activity,
      packet_loss: TrendingDown,
      active_users: Users,
      spectrum_efficiency: Zap
    };
    const Icon = iconMap[kpiName] || Activity;
    return <Icon size={24} />;
  };

  const formatKPIName = (name) => {
    return name.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const prepareTrendData = (trend) => {
    return trend.map((value, index) => ({
      name: `T${index + 1}`,
      value: value,
      time: `${index + 1}m ago`
    }));
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="tooltip-label">{label}</p>
          <p className="tooltip-value">{`Value: ${payload[0].value}`}</p>
        </div>
      );
    }
    return null;
  };

  const getHealthIcon = () => {
    switch(networkHealth) {
      case 'healthy': return <CheckCircle size={24} />;
      case 'warning': return <AlertCircle size={24} />;
      case 'degraded': return <AlertTriangle size={24} />;
      case 'critical': return <XCircle size={24} />;
      default: return <CheckCircle size={24} />;
    }
  };

  const getHealthMessage = () => {
    switch(networkHealth) {
      case 'healthy': return 'All Systems Operational';
      case 'warning': return 'Minor Issues Detected';
      case 'degraded': return 'Network Performance Degraded';
      case 'critical': return 'Critical Issues - Immediate Action Required';
      default: return 'System Status Unknown';
    }
  };

  if (viewMode === 'map') {
    return <MapView onStationSelect={handleStationSelect} />;
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader-container">
          <div className="loader"></div>
          <div className="loader-ring"></div>
        </div>
        <h2>Initializing Dashboard</h2>
        <p>Loading network performance metrics...</p>
      </div>
    );
  }

  const COLORS = ['#ef4444', '#10b981', '#3b82f6', '#f59e0b'];

  return (
    <div className="App">
      {/* Animated Background */}
      <div className="animated-background">
        <div className="gradient-orb orb-1"></div>
        <div className="gradient-orb orb-2"></div>
        <div className="gradient-orb orb-3"></div>
      </div>

      <header className="dashboard-header">
        <div className="header-left">
          <button className="back-to-map-btn" onClick={handleBackToMap}>
            <ArrowLeft size={20} />
            <span>Back to Map</span>
          </button>
          <div className="logo-container">
            <Signal className="header-icon" size={32} />
          </div>
          <div className="header-info">
            <h1>{selectedStation ? selectedStation.name : 'Telecom KPI Monitor'}</h1>
            <p className="header-subtitle">
              <Globe size={14} /> 
              {selectedStation ? `${selectedStation.city}, ${selectedStation.region} | ${selectedStation.id}` : 'Real-time Network Performance Dashboard'}
            </p>
          </div>
        </div>
        <div className="header-right">
          <button className="refresh-btn" onClick={() => fetchStationKPIData(selectedStation.id)} disabled={isRefreshing}>
            <RefreshCw size={16} className={isRefreshing ? 'spinning' : ''} />
            <span>Refresh</span>
          </button>
          <div className={`status-indicator ${connectionStatus}`}>
            <span className="status-dot"></span>
            <span className="status-text">
              {connectionStatus === 'connected' ? 'Live' : 
               connectionStatus === 'fetching' ? 'Updating' : 'Error'}
            </span>
          </div>
          <div className="last-update">
            <Server size={14} />
            <span>{lastUpdate.toLocaleTimeString()}</span>
          </div>
        </div>
      </header>

      <div className="dashboard-container">
        {/* Network Health Status Banner */}
        <div className={`health-banner ${networkHealth}`}>
          <div className="health-icon">
            {getHealthIcon()}
          </div>
          <div className="health-info">
            <h2>{getHealthMessage()}</h2>
            <p>{detectedIssues.length > 0 ? `${detectedIssues.length} issue(s) detected` : 'Network operating within normal parameters'}</p>
          </div>
          {detectedIssues.length > 0 && (
            <div className="health-count">
              <span className="issue-count">{detectedIssues.length}</span>
              <span className="issue-label">Issues</span>
            </div>
          )}
        </div>

        {/* Detected Issues Section - Only show if issues exist */}
        {detectedIssues.length > 0 && (
          <div className="issues-section">
            <div className="issues-header">
              <AlertTriangle size={20} />
              <h2>Automated Issue Detection</h2>
              <span className="issues-badge">{detectedIssues.length} Active</span>
            </div>
            <div className="issues-grid">
              {detectedIssues.map((issue, index) => {
                const Icon = issue.icon;
                return (
                  <div key={index} className={`issue-card ${issue.severity}`}>
                    <div className="issue-header">
                      <div className="issue-icon">
                        <Icon size={20} />
                      </div>
                      <div className="issue-title-section">
                        <h3>{issue.title}</h3>
                        <span className={`severity-badge ${issue.severity}`}>
                          {issue.severity.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <p className="issue-description">{issue.description}</p>
                    <div className="issue-recommendation">
                      <strong>💡 Recommendation:</strong> {issue.recommendation}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Statistics Overview */}
        <div className="stats-overview">
          <div className="stat-card">
            <div className="stat-icon excellent">
              <Wifi size={24} />
            </div>
            <div className="stat-info">
              <h3>Network Status</h3>
              <p className="stat-value">{networkHealth === 'healthy' ? 'Operational' : 'Degraded'}</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon good">
              <Users size={24} />
            </div>
            <div className="stat-info">
              <h3>Active Users</h3>
              <p className="stat-value">{kpiData.network_kpis.active_users.current.toLocaleString()}</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon warning">
              <Activity size={24} />
            </div>
            <div className="stat-info">
              <h3>Avg Latency</h3>
              <p className="stat-value">{kpiData.network_kpis.latency.current}ms</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon excellent">
              <TrendingUp size={24} />
            </div>
            <div className="stat-info">
              <h3>Throughput</h3>
              <p className="stat-value">{kpiData.network_kpis.average_throughput.current} Mbps</p>
            </div>
          </div>
        </div>

        {/* KPI Cards Grid with Enhanced Thresholds */}
        <div className="kpi-grid">
          {Object.entries(kpiData.network_kpis).map(([kpiName, kpiInfo]) => {
            const evaluation = evaluateKPIStatus(kpiName, kpiInfo.current, kpiInfo.threshold);
            const statusColor = getStatusColor(evaluation.status);
            
            return (
              <div key={kpiName} className={`kpi-card ${evaluation.status}`}>
                <div className="kpi-card-header">
                  <div className="kpi-icon-wrapper" style={{ background: statusColor.gradient }}>
                    {getKPIIcon(kpiName)}
                  </div>
                  <div className="kpi-title-section">
                    <h3>{formatKPIName(kpiName)}</h3>
                    <span className="kpi-status-label">{evaluation.label}</span>
                  </div>
                </div>
                
                <div className="kpi-metrics">
                  <div className="kpi-value-section">
                    <span className="value-number">{kpiInfo.current.toLocaleString()}</span>
                    <span className="value-unit">{kpiInfo.unit}</span>
                  </div>
                  <div className="kpi-threshold">
                    <span className="threshold-label">Threshold</span>
                    <span className="threshold-value">{kpiInfo.threshold} {kpiInfo.unit}</span>
                  </div>
                </div>

                {/* Threshold indicator bar */}
                <div className="threshold-bar">
                  <div 
                    className="threshold-fill" 
                    style={{ 
                      width: `${Math.min((kpiInfo.current / kpiInfo.threshold) * 100, 100)}%`,
                      background: statusColor.gradient
                    }}
                  ></div>
                </div>

                <div className="kpi-chart">
                  <ResponsiveContainer width="100%" height={80}>
                    <AreaChart data={prepareTrendData(kpiInfo.trend)}>
                      <defs>
                        <linearGradient id={`gradient-${kpiName}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={statusColor.primary} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={statusColor.primary} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke={statusColor.primary}
                        strokeWidth={2}
                        fill={`url(#gradient-${kpiName})`}
                        dot={false}
                      />
                      <Tooltip content={<CustomTooltip />} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Section */}
        <div className="charts-grid">
          {/* Station Info Card */}
          <div className="chart-card">
            <div className="chart-header">
              <h2>Base Station Information</h2>
              <span className="chart-subtitle">Tower details and coverage</span>
            </div>
            <div className="station-info-grid">
              <div className="info-item">
                <span className="info-label">Station ID</span>
                <span className="info-value">{selectedStation.id}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Status</span>
                <span className="info-value" style={{ 
                  color: selectedStation.status === 'operational' ? '#10b981' : 
                         selectedStation.status === 'warning' ? '#f59e0b' : '#6b7280' 
                }}>
                  {selectedStation.status.toUpperCase()}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Coverage Area</span>
                <span className="info-value">{selectedStation.coverage_radius} km</span>
              </div>
              <div className="info-item">
                <span className="info-label">Coordinates</span>
                <span className="info-value">
                  {selectedStation.latitude.toFixed(4)}°N, {selectedStation.longitude.toFixed(4)}°E
                </span>
              </div>
            </div>
          </div>

          {/* Alerts Panel */}
          <div className="chart-card alerts-panel">
            <div className="chart-header">
              <h2>Detected Issues</h2>
              <span className="chart-subtitle">Automated alerts for this station</span>
            </div>
            <div className="alerts-container">
              {detectedIssues.length > 0 ? (
                detectedIssues.map((issue, index) => {
                  const Icon = issue.icon;
                  return (
                    <div key={index} className={`alert-card ${issue.severity}`}>
                      <div className="alert-icon">
                        <Icon size={20} />
                      </div>
                      <div className="alert-details">
                        <p className="alert-message">{issue.title}</p>
                        <span className="alert-timestamp">{issue.description}</span>
                      </div>
                      <div className={`alert-severity-badge ${issue.severity}`}>
                        {issue.severity}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="no-issues">
                  <CheckCircle size={48} color="#10b981" />
                  <p>No issues detected</p>
                  <span>All systems operating normally</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="dashboard-footer">
        <div className="footer-content">
          <p>© 2024 Telecom Network Monitoring System</p>
          <span className="footer-divider">|</span>
          <p>Intelligent Alerting & Issue Detection</p>
          <span className="footer-divider">|</span>
          <p>Version 2.0.0</p>
        </div>
      </footer>
    </div>
  );
}

export default App;