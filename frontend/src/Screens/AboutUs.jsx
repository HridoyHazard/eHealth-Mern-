import { Link } from "react-router-dom";
import {
  FaHeartbeat,
  FaCheckCircle,
  FaArrowRight,
  FaShieldAlt,
  FaClock,
  FaUsers,
} from "react-icons/fa";
import images01 from "../images/Group 140.png";

const VALUES = [
  { icon: <FaShieldAlt />, title: "Trust & privacy", text: "Your health data and payments are handled securely." },
  { icon: <FaClock />, title: "Fast & reliable", text: "Appointments, medicines and blood support without the wait." },
  { icon: <FaUsers />, title: "Community first", text: "Built for patients, donors and doctors across Bangladesh." },
];

const AboutUs = () => {
  return (
    <div className="eh-container eh-page">
      <div className="eh-card overflow-hidden eh-animate-in">
        <div className="row g-0 align-items-center">
          <div className="col-lg-6">
            <div className="eh-card-pad" style={{ padding: "2.5rem" }}>
              <span className="eh-eyebrow">
                <FaHeartbeat /> About eHealth
              </span>
              <h1 style={{ fontSize: "clamp(1.8rem, 3.2vw, 2.6rem)", lineHeight: 1.15 }}>
                Healthcare that is accessible, efficient and personal.
              </h1>
              <p className="eh-muted mb-4">
                eHealth brings medicine delivery, doctor appointments, blood
                donation and emergency support into one modern platform. We
                believe everyone deserves quick access to the care they need —
                especially in emergencies.
              </p>
              <div className="eh-auth-points" style={{ marginBottom: "1.75rem" }}>
                <div className="eh-auth-point" style={{ color: "var(--eh-body)" }}>
                  <FaCheckCircle style={{ color: "var(--eh-primary)" }} /> One platform for everyday healthcare
                </div>
                <div className="eh-auth-point" style={{ color: "var(--eh-body)" }}>
                  <FaCheckCircle style={{ color: "var(--eh-primary)" }} /> Verified doctors and blood donors
                </div>
                <div className="eh-auth-point" style={{ color: "var(--eh-body)" }}>
                  <FaCheckCircle style={{ color: "var(--eh-primary)" }} /> Secure local and international payments
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/Doctor" className="btn btn-primary">
                  Book a doctor <FaArrowRight className="ms-2" size={12} />
                </Link>
                <Link to="/Contactus" className="btn btn-light">
                  Contact us
                </Link>
              </div>
            </div>
          </div>
          <div className="col-lg-6 d-flex align-items-center justify-content-center p-4" style={{ background: "var(--eh-primary-soft)" }}>
            <img src={images01} alt="About eHealth" className="img-fluid" style={{ maxHeight: 420 }} />
          </div>
        </div>
      </div>

      <div className="eh-feature-grid mt-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {VALUES.map((v) => (
          <div key={v.title} className="eh-card eh-card-hover eh-feature-card">
            <span className="eh-feature-icon" style={{ background: "var(--eh-primary-soft)", color: "var(--eh-primary-dark)" }}>
              {v.icon}
            </span>
            <h3>{v.title}</h3>
            <p>{v.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AboutUs;
