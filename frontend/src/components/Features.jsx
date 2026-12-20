import { Link } from "react-router-dom";
import {
  FaAmbulance,
  FaCapsules,
  FaTint,
  FaUserMd,
  FaComments,
  FaHeadset,
  FaArrowRight,
} from "react-icons/fa";

const FEATURES = [
  {
    icon: <FaCapsules />,
    title: "Online pharmacy",
    text: "Browse genuine medicines from trusted brands, add to cart and get them delivered to your doorstep.",
    to: "/Medicine",
    link: "Shop medicines",
    tone: { background: "#f0fdfa", color: "#0f766e" },
  },
  {
    icon: <FaUserMd />,
    title: "Doctor appointments",
    text: "Find the right specialist, check chamber schedules and book an appointment in a few clicks.",
    to: "/Doctor",
    link: "Find a doctor",
    tone: { background: "#eff6ff", color: "#1d4ed8" },
  },
  {
    icon: <FaTint />,
    title: "Blood donation",
    text: "Search verified blood donors by group and location, or request emergency blood units.",
    to: "/Blood",
    link: "Find donors",
    tone: { background: "#fff1f2", color: "#e11d48" },
  },
  {
    icon: <FaAmbulance />,
    title: "Emergency care",
    text: "Urgent medical needs handled fast with round-the-clock support and quick blood request approval.",
    to: "/requestblood",
    link: "Request blood",
    tone: { background: "#fff7ed", color: "#ea580c" },
  },
  {
    icon: <FaComments />,
    title: "Chat with support",
    text: "Have questions about doctors, medicines or an order? Message our team directly from your dashboard.",
    to: "/chat",
    link: "Open chat",
    tone: { background: "#f5f3ff", color: "#6d28d9" },
  },
  {
    icon: <FaHeadset />,
    title: "24/7 assistance",
    text: "Our care team is available around the clock to help you with orders, appointments and more.",
    to: "/Contactus",
    link: "Contact us",
    tone: { background: "#f0f9ff", color: "#0369a1" },
  },
];

const Features = () => {
  return (
    <section className="eh-section">
      <div className="eh-container">
        <div className="text-center mb-5">
          <span className="eh-eyebrow">What we offer</span>
          <h2 className="mb-2" style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
            Complete care, one platform
          </h2>
          <p className="eh-muted mx-auto" style={{ maxWidth: "56ch" }}>
            Everything you need for everyday healthcare — designed to be fast,
            reliable and easy to use.
          </p>
        </div>

        <div className="eh-feature-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="eh-card eh-card-hover eh-feature-card">
              <span className="eh-feature-icon" style={f.tone}>
                {f.icon}
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <Link to={f.to} className="eh-feature-link">
                {f.link} <FaArrowRight size={11} />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
