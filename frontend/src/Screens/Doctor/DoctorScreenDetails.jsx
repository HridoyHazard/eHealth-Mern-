import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "react-bootstrap";
import {
  FaArrowLeft,
  FaCalendarCheck,
  FaClock,
  FaComments,
  FaGraduationCap,
  FaHospital,
  FaMapMarkerAlt,
  FaStethoscope,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { useGetDoctorDetailsQuery } from "../../slices/doctorsApiSlice";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import { addToChoice } from "../../slices/choiceSlice";

const CHAMBER_MAPS = {
  medinova:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3618.9436812455024!2d91.85047709678955!3d24.899902600000008!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x37505536be64db9b%3A0x2c59a9310eef1711!2sMedinova%20Medical%20Services%20Ltd.!5e0!3m2!1sen!2sbd!4v1696529349591!5m2!1sen!2sbd",
  alharamain:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3619.2656612348183!2d91.87714957614342!3d24.888918344116885!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3751ab2d9985f76f%3A0x5f56b6ff53d48aa6!2sAl%20Haramain%20Hospital%20Private%20Limited!5e0!3m2!1sen!2sbd!4v1696599668456!5m2!1sen!2sbd",
  mount:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14474.635500511367!2d91.8250547871582!3d24.90961490000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x37505544775d6bf9%3A0xcec939c657524489!2sMount%20Adora%20Hospital%2C%20Akhalia!5e0!3m2!1sen!2sbd!4v1696599743395!5m2!1sen!2sbd",
  popular:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3618.960001635034!2d91.85485847614359!3d24.89934594369903!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x375055315d7dbd0d%3A0x495d54cee9ae255f!2sPopular%20Medical%20Center%20Ltd!5e0!3m2!1sen!2sbd!4v1696599792099!5m2!1sen!2sbd",
  njl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3618.9621682546117!2d91.85397057614365!3d24.899272043702044!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3750553151a3098b%3A0xb240d877fdcc954!2sHearing%20Centre%20NJL!5e0!3m2!1sen!2sbd!4v1696601309438!5m2!1sen!2sbd",
};

const DoctorScreenDetails = () => {
  const { id: doctorId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  const { data: doctor, isLoading, error } = useGetDoctorDetailsQuery(doctorId);

  const appointmentHandler = () => {
    dispatch(addToChoice({ ...doctor }));
    if (!userInfo) {
      navigate("/login?redirect=/appointmentdate");
    } else {
      navigate("/appointmentdate");
    }
  };

  const chatHandler = () => {
    navigate(userInfo ? "/chat" : "/login?redirect=/chat");
  };

  if (isLoading) return <Loader text="Loading doctor profile…" />;

  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">{error?.data?.message || "Doctor not found."}</Message>
        <Link to="/Doctor" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to doctors
        </Link>
      </div>
    );
  }

  const mapUrl = CHAMBER_MAPS[String(doctor.tag || "").toLowerCase()];

  return (
    <div className="eh-container eh-page">
      <Link to="/Doctor" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to doctors
      </Link>

      <div className="eh-card eh-card-pad mb-4 eh-animate-in">
        <div className="row g-4 align-items-center">
          <div className="col-md-3 text-center">
            <img
              src={doctor.image}
              alt={doctor.name}
              className="eh-doctor-photo"
              style={{ width: 170, height: 170 }}
            />
          </div>
          <div className="col-md-6">
            <span className="eh-badge eh-badge-primary mb-2">
              <FaStethoscope /> {doctor.specialist}
            </span>
            <h1 style={{ fontSize: "clamp(1.5rem, 2.6vw, 2rem)", marginBottom: "0.5rem" }}>
              {doctor.name}
            </h1>
            <p className="eh-muted d-flex align-items-center gap-2 mb-2">
              <FaGraduationCap /> {doctor.degree}
            </p>
            <p className="eh-muted d-flex align-items-center gap-2 mb-2">
              <FaHospital /> {doctor.chamber}
            </p>
            <p className="eh-muted d-flex align-items-center gap-2 mb-0">
              <FaClock /> Available {doctor.available}
            </p>
          </div>
          <div className="col-md-3">
            <div className="d-grid gap-2">
              <Button variant="primary" size="lg" onClick={appointmentHandler}>
                <FaCalendarCheck className="me-2" /> Book appointment
              </Button>
              <Button variant="light" onClick={chatHandler}>
                <FaComments className="me-2" /> Chat with us
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="eh-card eh-card-pad h-100 eh-map-card">
            <h2 className="eh-card-title mb-3">
              <FaMapMarkerAlt style={{ color: "var(--eh-danger)" }} /> Chamber location
            </h2>
            {mapUrl ? (
              <iframe
                src={mapUrl}
                title={`Map of ${doctor.chamber}`}
                className="eh-map-frame"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <p className="eh-muted mb-0">
                Location map is not available for this chamber yet. Please
                contact the chamber for directions.
              </p>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="eh-card eh-card-pad h-100">
            <h2 className="eh-card-title mb-3">Booking information</h2>
            <div className="eh-detail-row">
              <span className="label">Specialty</span>
              <span className="value">{doctor.specialist}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Chamber</span>
              <span className="value">{doctor.chamber}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Schedule</span>
              <span className="value">{doctor.available}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Consultation</span>
              <span className="value">In-person at chamber</span>
            </div>
            <hr className="eh-divider" />
            <p className="eh-muted eh-text-sm mb-0">
              Choose a date and time that falls within the doctor's schedule.
              Your appointment will be confirmed by our team.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorScreenDetails;
