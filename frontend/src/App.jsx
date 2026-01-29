import React, { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  BookOpen,
  Search,
  ShieldCheck,
  Plus,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  ListChecks,
  History,
  Info
} from 'lucide-react'

// Constants for categories
const CATEGORIES = {
  RISK: 'badge-danger',
  PSYCHOLOGY: 'badge-warning',
  TECHNIQUE: 'badge-accent'
};

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [trades, setTrades] = useState([]);
  const [rules, setRules] = useState([]);
  const [stockAnalyses, setStockAnalyses] = useState([]);
  const [showNewTradeModal, setShowNewTradeModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tradesRes, rulesRes, analysesRes] = await Promise.all([
        fetch('/api/v1/trades').then(res => res.json()),
        fetch('/api/v1/rules').then(res => res.json()),
        fetch('/api/v1/stock-analysis').then(res => res.json())
      ]);
      setTrades(tradesRes);
      setRules(rulesRes);
      setStockAnalyses(analysesRes);
    } catch (err) {
      console.error("Failed to fetch data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleTradeCommit = async (tradeData) => {
    try {
      // Map checklist to a string of rule names for the backend
      const checkedRuleNames = Object.keys(tradeData.checklist)
        .filter(id => tradeData.checklist[id])
        .map(id => rules.find(r => r.id.toString() === id)?.name)
        .filter(Boolean)
        .join(', ');

      const tradeToSubmit = {
        ...tradeData,
        checklistStatus: checkedRuleNames
      };

      const response = await fetch('/api/v1/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tradeToSubmit)
      });
      const result = await response.json();
      if (result.status === 'REJECTED') {
        alert(`Rule Violation: ${result.rejectionReason}`);
      }
      fetchData();
      setShowNewTradeModal(false);
    } catch (err) {
      alert("Error submitting trade");
    }
  };

  const closeTrade = async (id, pnl, learning) => {
    try {
      await fetch(`/api/v1/trades/${id}/close`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pnl, learningOutcome: learning })
      });
      fetchData();
    } catch (err) {
      alert("Error closing trade");
    }
  };

  const activateTrade = async (id) => {
    try {
      await fetch(`/api/v1/trades/${id}/activate`, {
        method: 'PUT'
      });
      fetchData();
    } catch (err) {
      alert("Error activating trade");
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div style={{ width: 32, height: 32, background: 'var(--accent-color)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={20} color="white" />
          </div>
          <h2>SwingFlow</h2>
        </div>

        <nav className="nav-links">
          <NavItem
            id="dashboard"
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
            active={activeTab === 'dashboard'}
            onClick={setActiveTab}
          />
          <NavItem
            id="journal"
            icon={<BookOpen size={20} />}
            label="Trade Journal"
            active={activeTab === 'journal'}
            onClick={setActiveTab}
          />
          <NavItem
            id="watchlist"
            icon={<Search size={20} />}
            label="Stock Database"
            active={activeTab === 'watchlist'}
            onClick={setActiveTab}
          />
          <NavItem
            id="rules"
            icon={<ShieldCheck size={20} />}
            label="Rules & Regs"
            active={activeTab === 'rules'}
            onClick={setActiveTab}
          />
        </nav>

        <div style={{ marginTop: 'auto' }}>
          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => setShowNewTradeModal(true)}
          >
            <Plus size={20} /> Commit Trade
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'dashboard' && <Dashboard trades={trades} onActivate={activateTrade} stats={{ dailyPnl: 0, weeklyPnl: 0 }} />}
        {activeTab === 'journal' && <Journal trades={trades} onRecordLearning={closeTrade} />}
        {activeTab === 'watchlist' && <Watchlist analyses={stockAnalyses} onRefresh={fetchData} />}
        {activeTab === 'rules' && <Rules rules={rules} onRefresh={fetchData} />}
      </main>

      {/* New Trade Modal */}
      {showNewTradeModal && (
        <NewTradeModal
          onClose={() => setShowNewTradeModal(false)}
          onSubmit={handleTradeCommit}
          rules={rules}
          stockAnalyses={stockAnalyses}
        />
      )}
    </div>
  )
}

function NavItem({ id, icon, label, active, onClick }) {
  return (
    <button className={`nav-item ${active ? 'active' : ''}`} onClick={() => onClick(id)}>
      {icon}
      <span>{label}</span>
    </button>
  )
}

function Dashboard({ trades, stats, onActivate }) {
  const openTrades = trades.filter(t => t.status === 'OPEN');
  const plannedTrades = trades.filter(t => t.status === 'PLANNED');
  const totalPnl = trades.reduce((acc, t) => acc + (t.pnl || 0), 0);

  return (
    <div className="animate-slide-up">
      <header className="page-header">
        <div>
          <h1 className="page-title">Performance Dashboard</h1>
          <p className="page-subtitle">Track your trading discipline and outcomes.</p>
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Clock size={16} /> Last updated: {new Date().toLocaleTimeString()}
        </div>
      </header>

      <div className="grid-3" style={{ marginBottom: '2.5rem' }}>
        <div className="glass-pane stat-card">
          <span className="stat-label">Total Net Realized</span>
          <span className={`stat-value ${totalPnl >= 0 ? 'text-success' : 'text-danger'}`} style={{ color: totalPnl >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
            ₹{totalPnl.toLocaleString()}
          </span>
        </div>
        <div className="glass-pane stat-card">
          <span className="stat-label">Active Positions</span>
          <span className="stat-value">{openTrades.length}</span>
        </div>
        <div className="glass-pane stat-card">
          <span className="stat-label">Daily Performance</span>
          <span className="stat-value" style={{ color: 'var(--text-primary)' }}>₹0</span>
        </div>
      </div>

      {
        plannedTrades.length > 0 && (
          <div className="glass-pane" style={{ marginBottom: '2.5rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ListChecks size={20} color="var(--accent-color)" /> Today's Plan
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.75rem' }}>Symbol</th>
                    <th style={{ padding: '0.75rem' }}>Direction</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Entry</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Stop Loss</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Target</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Qty</th>
                    <th style={{ padding: '0.75rem' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {plannedTrades.map(trade => (
                    <tr key={trade.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.75rem', fontWeight: '600' }}>{trade.symbol}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span className={trade.direction === 'BUY' ? 'text-success' : 'text-danger'}>{trade.direction}</span>
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{trade.entryPrice}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{trade.stopLoss}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{trade.targetPrice || '-'}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>{trade.quantity}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <button className="btn btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }} onClick={() => onActivate(trade.id)}>
                          Execute
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }

      <div className="grid-2">
        <div className="glass-pane">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={20} color="var(--accent-color)" /> Market Awareness
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Rule Status</p>
              <p style={{ fontWeight: '600', marginTop: '0.25rem', color: 'var(--success-color)' }}>Market is in Open Execution phase (9:45+)</p>
            </div>
            <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Circuit Breakers</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem' }}>Daily Max Loss (1%)</span>
                <span className="badge badge-success">OK</span>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-pane">
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <History size={20} color="var(--purple-color)" /> Recent Activity
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {trades.slice(0, 4).map(trade => (
              <div key={trade.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.02)' }}>
                <div>
                  <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>{trade.symbol}</span>
                  <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{trade.direction}</span>
                </div>
                <span className={`badge ${trade.status === 'REJECTED' ? 'badge-danger' : trade.status === 'OPEN' ? 'badge-accent' : 'badge-success'}`}>
                  {trade.status}
                </span>
              </div>
            ))}
            {trades.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>No recent activity.</p>}
          </div>
        </div>
      </div>
    </div >
  )
}

function Journal({ trades, onRecordLearning }) {
  const [learningModal, setLearningModal] = useState(null);

  return (
    <div className="animate-slide-up">
      <header className="page-header">
        <div>
          <h1 className="page-title">Trade Journal</h1>
          <p className="page-subtitle">A lifetime history of every decision made.</p>
        </div>
      </header>

      <div className="glass-pane overflow-hidden">
        <div style={{ padding: '0 0.5rem' }}>
          {trades.map(trade => (
            <div key={trade.id} className="data-row" style={{ gridTemplateColumns: '80px 120px 1fr 120px 120px 100px' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{new Date(trade.entryTime).toLocaleDateString()}</div>
              <div>
                <span style={{ fontWeight: '700', letterSpacing: '0.01em' }}>{trade.symbol}</span>
                <div style={{ fontSize: '0.7rem', color: trade.direction === 'BUY' ? 'var(--success-color)' : 'var(--danger-color)' }}>{trade.direction}</div>
              </div>
              <div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '400px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {trade.tradeIdea}
                </p>
                {trade.status === 'REJECTED' && <p style={{ fontSize: '0.7rem', color: 'var(--danger-color)' }}><AlertTriangle size={10} style={{ display: 'inline', marginRight: 4 }} /> {trade.rejectionReason}</p>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Entry Price</div>
                <div style={{ fontWeight: '600' }}>₹{trade.entryPrice}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>P&L</div>
                <div style={{ fontWeight: '600', color: trade.pnl >= 0 ? 'var(--success-color)' : 'var(--danger-color)' }}>
                  {trade.pnl ? `₹${trade.pnl}` : '--'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                {trade.status === 'OPEN' ? (
                  <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }} onClick={() => setLearningModal(trade)}>Close Trade</button>
                ) : (
                  <span className={`badge ${trade.status === 'REJECTED' ? 'badge-danger' : trade.status === 'CLOSED' ? 'badge-success' : 'badge-accent'}`}>
                    {trade.status}
                  </span>
                )}
              </div>
            </div>
          ))}
          {trades.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>No journals found. Commit your first trade to begin.</p>}
        </div>
      </div>

      {learningModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-pane" style={{ maxWidth: '500px', width: '100%' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Close Trade: {learningModal.symbol}</h3>
            <div style={{ marginBottom: '1rem' }}>
              <label>Final P&L (use negative for loss)</label>
              <input type="number" id="closePnl" placeholder="0.00" autoFocus />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label>Learning Outcome / Observations</label>
              <textarea id="closeLearning" rows="3" placeholder="What did you learn? Did you follow your exit strategy?"></textarea>
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setLearningModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => {
                const pnl = document.getElementById('closePnl').value;
                const learning = document.getElementById('closeLearning').value;
                onRecordLearning(learningModal.id, pnl, learning);
                setLearningModal(null);
              }}>Commit & Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Watchlist({ analyses, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({ symbol: '', businessNotes: '', patternsObserved: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await fetch('/api/v1/stock-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      onRefresh();
      setEditing(null);
      setFormData({ symbol: '', businessNotes: '', patternsObserved: '' });
    } catch (err) {
      alert("Error saving analysis");
    }
  };

  return (
    <div className="animate-slide-up">
      <header className="page-header">
        <div>
          <h1 className="page-title">Stock Intelligence</h1>
          <p className="page-subtitle">Historical patterns and business insights for your core 20-30 stocks.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={20} /> Add Stock
        </button>
      </header>

      {editing && (
        <div className="glass-pane fade-in" style={{ marginBottom: '2rem', border: '1px solid var(--accent-color)' }}>
          <form onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              <div>
                <label>Symbol</label>
                <input
                  value={formData.symbol}
                  onChange={e => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                  placeholder="e.g. HDFCBANK"
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label>Business Insights</label>
                  <textarea
                    value={formData.businessNotes}
                    onChange={e => setFormData({ ...formData, businessNotes: e.target.value })}
                    placeholder="What does this company do? Main revenue drivers?"
                    rows="3"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Technical Patterns</label>
                  <textarea
                    value={formData.patternsObserved}
                    onChange={e => setFormData({ ...formData, patternsObserved: e.target.value })}
                    placeholder="Common patterns? Range bound? High beta?"
                    rows="3"
                  />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Intelligence</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid-2">
        {analyses.map(stock => (
          <div key={stock.id} className="glass-pane" style={{ position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.4rem' }}>{stock.symbol}</h3>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Last updated: {new Date(stock.lastUpdated).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <p className="stat-label" style={{ fontSize: '0.7rem', marginBottom: '0.25rem' }}>Business Notes</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{stock.businessNotes || "No business notes added yet."}</p>
              </div>
              <div>
                <p className="stat-label" style={{ fontSize: '0.7rem', marginBottom: '0.25rem' }}>Observed Patterns</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{stock.patternsObserved || "No patterns recorded yet."}</p>
              </div>
            </div>
            <button
              className="btn-secondary"
              style={{ position: 'absolute', bottom: '1.5rem', right: '1.5rem', padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
              onClick={() => {
                setFormData(stock);
                setEditing(stock.id);
              }}
            >
              Edit
            </button>
          </div>
        ))}
        {analyses.length === 0 && <p style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)', padding: '4rem' }}>Your stock database is empty. Add stocks you track regularly.</p>}
      </div>
    </div>
  )
}

function Rules({ rules, onRefresh }) {
  return (
    <div className="animate-slide-up">
      <header className="page-header">
        <div>
          <h1 className="page-title">Trading Constitution</h1>
          <p className="page-subtitle">Your core laws and regulations. Discipline is the only secret.</p>
        </div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {rules.map(rule => (
          <div key={rule.id} className="glass-pane" style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
            <div style={{ marginTop: '0.25rem' }}>
              <span className={`badge ${CATEGORIES[rule.category]}`}>{rule.category}</span>
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{rule.name}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{rule.description}</p>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: rule.active ? 'var(--success-color)' : 'var(--text-muted)' }}></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function NewTradeModal({ onClose, onSubmit, rules, stockAnalyses }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    symbol: '',
    direction: 'BUY',
    entryPrice: '',
    stopLoss: '',
    targetPrice: '',
    quantity: '',
    tradeIdea: '',
    checklist: {}
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const toggleChecklist = (ruleId) => {
    setFormData(prev => ({
      ...prev,
      checklist: { ...prev.checklist, [ruleId]: !prev.checklist[ruleId] }
    }));
  };

  const calculateMetrics = () => {
    if (!formData.entryPrice || !formData.stopLoss || !formData.quantity) return null;

    const entry = parseFloat(formData.entryPrice);
    const sl = parseFloat(formData.stopLoss);
    const target = parseFloat(formData.targetPrice) || 0;
    const qty = parseInt(formData.quantity);

    // Risk Calculation
    const riskPerShare = Math.abs(entry - sl);
    const riskAmount = riskPerShare * qty;

    // Reward Calculation
    let rewardAmount = 0;
    let rrRatio = 0;

    if (target > 0) {
      const rewardPerShare = Math.abs(target - entry);
      rewardAmount = rewardPerShare * qty;
      rrRatio = riskAmount > 0 ? (rewardAmount / riskAmount).toFixed(1) : 0;
    }

    return {
      risk: riskAmount.toFixed(2),
      reward: rewardAmount > 0 ? rewardAmount.toFixed(2) : null,
      rr: rrRatio
    };
  };

  const metrics = calculateMetrics();
  const maxRisk = 10000; // 1% of 10L capital

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-pane fade-in" style={{ maxWidth: '700px', width: '100%', padding: '2.5rem', border: '1px solid rgba(255,255,255,0.15)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.75rem' }}>Commit New Trade</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Step {step} of 2: {step === 1 ? 'Quantitative Setup' : 'Qualitative Validation'}</p>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', color: 'var(--text-muted)' }}>✕</button>
        </div>

        {step === 1 ? (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              <div>
                <label>Symbol</label>
                <input
                  name="symbol"
                  value={formData.symbol}
                  onChange={handleChange}
                  placeholder="e.g. RELIANCE"
                  autoFocus
                  list="stock-suggestions"
                  autoComplete="off"
                />
                <datalist id="stock-suggestions">
                  {stockAnalyses && stockAnalyses.map(stock => (
                    <option key={stock.id} value={stock.symbol} />
                  ))}
                </datalist>
              </div>
              <div>
                <label>Direction</label>
                <select name="direction" value={formData.direction} onChange={handleChange}>
                  <option value="BUY">BUY (Long)</option>
                  <option value="SELL">SELL (Short)</option>
                </select>
              </div>
              <div className="stat-card" style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <span className="stat-label" style={{ fontSize: '0.7rem' }}>Risk (Loss)</span>
                <span style={{ fontSize: '1.25rem', fontWeight: '800', color: metrics && parseFloat(metrics.risk) > maxRisk ? 'var(--danger-color)' : 'var(--text-primary)' }}>
                  ₹{metrics ? metrics.risk : '0.00'}
                </span>
                {metrics && parseFloat(metrics.risk) > maxRisk && <p style={{ fontSize: '0.65rem', color: 'var(--danger-color)' }}>Exceeds 1% Limit</p>}
              </div>
              <div className="stat-card" style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <span className="stat-label" style={{ fontSize: '0.7rem' }}>Reward (Profit)</span>
                <span style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--success-color)' }}>
                  {metrics && metrics.reward ? `₹${metrics.reward}` : '--'}
                </span>
                {metrics && metrics.rr > 0 && <p style={{ fontSize: '0.65rem', color: 'var(--success-color)' }}>1:{metrics.rr} RR</p>}
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
                <div>
                  <label>Entry Price</label>
                  <input type="number" name="entryPrice" value={formData.entryPrice} onChange={handleChange} placeholder="0.00" />
                </div>
                <div>
                  <label>Stop Loss</label>
                  <input type="number" name="stopLoss" value={formData.stopLoss} onChange={handleChange} placeholder="0.00" />
                </div>
                <div>
                  <label>Target Price</label>
                  <input type="number" name="targetPrice" value={formData.targetPrice} onChange={handleChange} placeholder="Optional" />
                </div>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label>Quantity</label>
                <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} placeholder="0" />
              </div>
            </div>
            <div style={{ marginBottom: '2rem' }}>
              <label>The "Big Idea" (Reason for trade)</label>
              <textarea name="tradeIdea" value={formData.tradeIdea} onChange={handleChange} rows="2" placeholder="Describe the pattern and logic..."></textarea>
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={onClose}>Discard</button>
              <button className="btn btn-primary" onClick={() => setStep(2)} disabled={!formData.symbol || !formData.entryPrice || !formData.stopLoss}>
                Continue to Validation <ChevronRight size={18} />
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ListChecks size={20} color="var(--accent-color)" /> Pre-Flight Checklist
              </h3>
              <div className="scrollbar-hide" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
                {rules.filter(r => r.active).map(rule => (
                  <label key={rule.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', cursor: 'pointer', margin: 0 }}>
                    <input
                      type="checkbox"
                      style={{ width: 'auto', marginTop: '0.25rem' }}
                      checked={!!formData.checklist[rule.id]}
                      onChange={() => toggleChecklist(rule.id)}
                    />
                    <div>
                      <span style={{ fontWeight: '600', color: 'white', display: 'block' }}>{rule.name}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{rule.description}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>Back</button>
              <button
                className="btn btn-secondary"
                onClick={() => onSubmit({ ...formData, status: 'PLANNED' })}
              >
                Save Plan
              </button>
              <button
                className="btn btn-primary"
                style={{ background: 'var(--success-color)' }}
                onClick={() => onSubmit({ ...formData, status: 'OPEN' })}
              >
                Execute Now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
