import {
  FaHeartbeat,
  FaTooth,
  FaBrain,
  FaBone,
  FaEye,
  FaBaby,
  FaLungs,
  FaUserNurse,
} from "react-icons/fa";

const SERVICES = [
  { icon: <FaHeartbeat />, name: "Cardiology", text: "Care for heart and circulation problems." },
  { icon: <FaTooth />, name: "Dental care", text: "Routine checkups, fillings and oral health." },
  { icon: <FaBrain />, name: "Neurology", text: "Diagnosis and treatment for brain and nerves." },
  { icon: <FaBone />, name: "Orthopedics", text: "Bones, joints, muscles and spine care." },
  { icon: <FaEye />, name: "Ophthalmology", text: "Complete eye exams and vision care." },
  { icon: <FaBaby />, name: "Pediatrics", text: "Dedicated healthcare for children." },
  { icon: <FaLungs />, name: "Pulmonology", text: "Respiratory and lung disease treatment." },
  { icon: <FaUserNurse />, name: "General medicine", text: "Primary care for everyday health needs." },
];

const Service = () => {
  return (
    <section className="eh-section" style={{ background: "#fff", borderTop: "1px solid var(--eh-border)", borderBottom: "1px solid var(--eh-border)" }}>
      <div className="eh-container">
        <div className="text-center mb-5">
          <span className="eh-eyebrow">Departments</span>
          <h2 style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>Specialties we cover</h2>
        </div>
        <div className="eh-service-grid">
          {SERVICES.map((s) => (
            <div key={s.name} className="eh-card eh-card-hover eh-service-card">
              <span className="eh-service-icon">{s.icon}</span>
              <h4>{s.name}</h4>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Service;
