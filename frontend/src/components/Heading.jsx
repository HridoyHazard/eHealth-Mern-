import { Link } from "react-router-dom";
import {
  FaCalendarCheck,
  FaCapsules,
  FaTint,
  FaShieldAlt,
} from "react-icons/fa";
import heroImage from "../images/Abortionamico591x531.png";

const Heading = () => {
  return (
    <section className="eh-hero">
      <div className="eh-container">
        <div className="eh-hero-inner">
          <div className="eh-animate-in">
            <span className="eh-eyebrow">
              <FaShieldAlt /> Trusted healthcare, all in one place
            </span>
            <h1>
              Your health, <span className="accent">our priority</span> — care
              that comes to you.
            </h1>
            <p className="eh-hero-lead">
              Order medicines online, book appointments with experienced
              doctors, find blood donors in seconds and request emergency
              blood — everything from one modern platform.
            </p>
            <div className="eh-hero-actions">
              <Link to="/Doctor" className="btn btn-primary btn-lg">
                <FaCalendarCheck className="me-2" /> Book an appointment
              </Link>
              <Link to="/Medicine" className="btn btn-light btn-lg">
                <FaCapsules className="me-2" /> Shop medicines
              </Link>
            </div>
            <div className="eh-hero-stats">
              <div className="eh-hero-stat">
                <strong>40+</strong>
                <span>Appointments booked</span>
              </div>
              <div className="eh-hero-stat">
                <strong>1,200+</strong>
                <span>Happy patients</span>
              </div>
              <div className="eh-hero-stat">
                <strong>24/7</strong>
                <span>Emergency support</span>
              </div>
            </div>
          </div>

          <div className="eh-hero-visual">
            <img src={heroImage} alt="Doctor illustration" />
            <div className="eh-hero-card one">
              <span className="eh-hc-icon" style={{ background: "#ecfdf5", color: "#059669" }}>
                <FaCalendarCheck />
              </span>
              <span>
                Appointment confirmed
                <small>Dr. Nazrul Islam · Today 6:00 PM</small>
              </span>
            </div>
            <div className="eh-hero-card two">
              <span className="eh-hc-icon" style={{ background: "#fff1f2", color: "#e11d48" }}>
                <FaTint />
              </span>
              <span>
                O+ donor found nearby
                <small>Responded in 4 minutes</small>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Heading;
