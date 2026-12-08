import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { authHeaders } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/parcels/my', authHeaders(token));
        if (!ignore) {
          setParcels(res.data.data || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setActionMessage('');
    try {
      const res = await api.patch(
        `/parcels/${target._id}/cancel`,
        {},
        authHeaders(token)
      );
      const updatedParcel = res.data.data;

      // Update cancelled parcel in existing state without refetching
      setParcels((prev) =>
        prev.map((item) => (item._id === updatedParcel._id ? updatedParcel : item))
      );
      setActionMessage(`Parcel ${updatedParcel.trackingId} has been cancelled.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionMessage(
        err.response?.data?.message || 'Unable to cancel parcel at this time.'
      );
    }
  }

  // Client-side filter using .filter() without making another API request
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header-row">
        <div>
          <h1>My Parcels</h1>
          <p className="muted">Track your shipments or cancel newly booked parcels.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter parcels by status">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={statusFilter === status ? 'filter-pill active' : 'filter-pill'}
          >
            {status}
          </button>
        ))}
      </div>

      {actionMessage && (
        <div className="alert alert-info" role="status">
          {actionMessage}
        </div>
      )}

      {loading && (
        <div className="state-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your parcels…</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="state-box card">
          <p className="muted">
            {parcels.length === 0
              ? 'You have not booked any parcels yet.'
              : `No parcels found with status "${statusFilter}".`}
          </p>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
