import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { authHeaders } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function fetchHubs() {
      setHubsLoading(true);
      setHubsError('');
      try {
        const res = await api.get('/hubs');
        if (ignore) return;
        const list = res.data.data || [];
        setHubs(list);
        const firstOperational = list.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch {
        if (!ignore) {
          setHubsError('Unable to load dispatch hubs. Please refresh the page.');
        }
      } finally {
        if (!ignore) setHubsLoading(false);
      }
    }

    fetchHubs();
    return () => {
      ignore = true;
    };
  }, []);

  // Derived during rendering (not stored in separate state)
  const numericWeight = Number(weightKg);
  const serviceMultiplier = serviceType === 'express' ? 1.5 : 1;
  const hasValidWeight = Number.isFinite(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30;
  const estimatedCharge = hasValidWeight
    ? Math.round((50 + 20 * numericWeight) * serviceMultiplier)
    : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const response = await api.post(
        '/parcels',
        {
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        },
        authHeaders(token)
      );

      setBookedParcel(response.data.data);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setSubmitError(
        err.response?.data?.message || 'Failed to book parcel. Please verify your inputs.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p className="muted">
          Select an operational origin hub, enter shipment details, and confirm your booking.
        </p>
      </div>

      <div className="booking-layout">
        <div className="card">
          {hubsError && (
            <div className="alert alert-error" role="alert">
              {hubsError}
            </div>
          )}

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          {bookedParcel && (
            <div className="alert alert-success" role="status">
              <strong>Parcel booked successfully!</strong> Tracking ID:{' '}
              <code className="tracking-highlight">{bookedParcel.trackingId}</code> (Charge: ₹
              {bookedParcel.charge})
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="originHubId">Origin Hub</label>
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                <option value="" disabled>
                  {hubsLoading ? 'Loading hubs…' : 'Select origin hub'}
                </option>
                {hubs.map((hub) => (
                  <option
                    key={hub._id}
                    value={hub._id}
                    disabled={!hub.isOperational}
                  >
                    {hub.name} — {hub.city} ({hub.pincode})
                    {!hub.isOperational ? ' [Non-Operational]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g., Pune"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weightKg">Weight (kg) — 0.1 to 30</label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Service Type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard (1x)</option>
                  <option value="express">Express (1.5x)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || hubsLoading || !originHubId}
            >
              {submitting ? 'Booking Parcel…' : 'Confirm Booking'}
            </button>
          </form>
        </div>

        <aside className="card summary-card">
          <h2>Fare Estimate</h2>
          <p className="muted">Calculated live from weight and service tier.</p>

          <div className="estimate-box">
            <span className="estimate-label">Estimated Charge</span>
            <strong className="estimate-amount">
              {hasValidWeight ? `₹${estimatedCharge}` : '—'}
            </strong>
          </div>

          <ul className="rate-breakdown">
            <li>Base pickup fee: ₹50</li>
            <li>Weight rate: ₹20 × {hasValidWeight ? numericWeight : 0} kg</li>
            <li>
              Service multiplier: {serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
