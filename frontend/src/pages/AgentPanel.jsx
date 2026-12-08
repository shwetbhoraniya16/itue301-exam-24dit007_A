import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { authHeaders } from '../services/api';
import { useAuth } from '../context/AuthContext';

const WORKFLOW_STEPS = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
];

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusResult, setStatusResult] = useState(null);
  const [statusError, setStatusError] = useState('');

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubMessage, setHubMessage] = useState('');
  const [cacheHeader, setCacheHeader] = useState('');

  async function loadHubs() {
    setHubsLoading(true);
    try {
      const res = await api.get('/hubs');
      setHubs(res.data.data || []);
      setCacheHeader(res.headers['x-cache'] || '');
    } catch {
      setHubMessage('Failed to load hubs.');
    } finally {
      setHubsLoading(false);
    }
  }

  useEffect(() => {
    loadHubs();
  }, []);

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setStatusError('');
    setStatusResult(null);
    setStatusLoading(true);

    try {
      const res = await api.patch(
        `/parcels/${parcelId.trim()}/status`,
        { status: nextStatus },
        authHeaders(token)
      );
      setStatusResult(res.data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setStatusError(
        err.response?.data?.message || 'Could not update parcel status.'
      );
    } finally {
      setStatusLoading(false);
    }
  }

  async function toggleHubOperational(hub) {
    setHubMessage('');
    try {
      const res = await api.patch(
        `/hubs/${hub._id}`,
        { isOperational: !hub.isOperational },
        authHeaders(token)
      );
      const updated = res.data.data;
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setHubMessage(
        `${updated.name} marked as ${updated.isOperational ? 'Operational' : 'Non-Operational'}. Hub cache invalidated.`
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setHubMessage(err.response?.data?.message || 'Failed to update hub.');
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p className="muted">
          Advance parcel delivery milestones and manage hub operational availability.
        </p>
      </div>

      <div className="agent-grid">
        <div className="card">
          <h2>Update Parcel Status</h2>
          <p className="muted">
            Forward-only workflow: {WORKFLOW_STEPS.join(' → ')}
          </p>

          {statusError && (
            <div className="alert alert-error" role="alert">
              {statusError}
            </div>
          )}

          {statusResult && (
            <div className="alert alert-success" role="status">
              Updated <strong>{statusResult.trackingId}</strong> to{' '}
              <code>{statusResult.status}</code>.
            </div>
          )}

          <form onSubmit={handleStatusUpdate} className="form-stack">
            <div className="form-group">
              <label htmlFor="parcelId">Parcel ID (MongoDB ObjectId)</label>
              <input
                id="parcelId"
                type="text"
                value={parcelId}
                onChange={(e) => setParcelId(e.target.value)}
                placeholder="Paste parcel _id here"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="nextStatus">Next Status</label>
              <select
                id="nextStatus"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                <option value="in-transit">in-transit</option>
                <option value="out-for-delivery">out-for-delivery</option>
                <option value="delivered">delivered</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={statusLoading}>
              {statusLoading ? 'Updating…' : 'Advance Parcel Status'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="hubs-header">
            <div>
              <h2>Hub Directory & Cache Control</h2>
              <p className="muted">
                Toggling a hub invalidates the 60s server hub cache.
                {cacheHeader && (
                  <span className="cache-badge"> Last X-Cache: {cacheHeader}</span>
                )}
              </p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadHubs}>
              Refresh Hubs
            </button>
          </div>

          {hubMessage && (
            <div className="alert alert-info" role="status">
              {hubMessage}
            </div>
          )}

          {hubsLoading ? (
            <p className="muted">Loading hubs…</p>
          ) : (
            <div className="hub-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-row">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="muted small-text">
                      {hub.city} • {hub.pincode}
                    </div>
                  </div>
                  <div className="hub-actions">
                    <span
                      className={
                        hub.isOperational
                          ? 'status-badge status-delivered'
                          : 'status-badge status-cancelled'
                      }
                    >
                      {hub.isOperational ? 'Operational' : 'Maintenance'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => toggleHubOperational(hub)}
                    >
                      {hub.isOperational ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
