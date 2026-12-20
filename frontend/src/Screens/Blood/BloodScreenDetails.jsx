import { Link, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaTint,
  FaUser,
} from "react-icons/fa";
import { useGetBloodDetailsQuery } from "../../slices/bloodsApiSlice";
import Message from "../../components/Message";
import Loader from "../../components/Loader";

const BloodScreenDetails = () => {
  const { id: bloodId } = useParams();
  const { data: blood, isLoading, error } = useGetBloodDetailsQuery(bloodId);

  if (isLoading) return <Loader text="Loading donor…" />;

  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">{error?.data?.message || "Donor not found."}</Message>
        <Link to="/Blood" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to donors
        </Link>
      </div>
    );
  }

  return (
    <div className="eh-container eh-page">
      <Link to="/Blood" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to donors
      </Link>

      <div className="eh-card eh-card-pad eh-animate-in" style={{ maxWidth: 860, margin: "0 auto" }}>
        <div className="row g-4 align-items-center">
          <div className="col-md-4 text-center">
            <img
              src={blood.image}
              alt={blood.name}
              className="rounded-4"
              style={{ width: "100%", maxWidth: 240, aspectRatio: "1 / 1", objectFit: "cover" }}
            />
          </div>
          <div className="col-md-8">
            <div className="d-flex align-items-center gap-3 mb-2">
              <span className="eh-blood-chip" style={{ minWidth: 58, height: 58, fontSize: "1.15rem" }}>
                {blood.group}
              </span>
              <div>
                <h1 style={{ fontSize: "clamp(1.4rem, 2.4vw, 1.9rem)", margin: 0 }}>{blood.name}</h1>
                <span className="eh-badge eh-badge-success mt-1">
                  <FaTint /> Available to donate
                </span>
              </div>
            </div>

            <div className="eh-divider" />

            <div className="row g-3">
              <div className="col-sm-6">
                <div className="eh-detail-row">
                  <span className="label">
                    <FaUser className="me-1" /> Age
                  </span>
                  <span className="value">{blood.age} years</span>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="eh-detail-row">
                  <span className="label">
                    <FaCalendarAlt className="me-1" /> Last donation
                  </span>
                  <span className="value">{blood.lastdonate}</span>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="eh-detail-row">
                  <span className="label">
                    <FaMapMarkerAlt className="me-1" /> Area
                  </span>
                  <span className="value">{blood.address}</span>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="eh-detail-row">
                  <span className="label">
                    <FaPhoneAlt className="me-1" /> Contact
                  </span>
                  <span className="value">{blood.contact}</span>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-4">
              <a href={`tel:${blood.contact}`} className="btn btn-primary me-2">
                <FaPhoneAlt className="me-2" /> Call donor
              </a>
              <Link to="/requestblood" className="btn btn-light">
                <FaTint className="me-2" /> Request blood
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BloodScreenDetails;
