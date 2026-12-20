import { FaCalendarCheck, FaUsers, FaSmile, FaPills } from "react-icons/fa";

const STATS = [
  { icon: <FaCalendarCheck />, value: "40+", label: "Appointments" },
  { icon: <FaUsers />, value: "100+", label: "Registered users" },
  { icon: <FaSmile />, value: "1,200+", label: "Happy patients" },
  { icon: <FaPills />, value: "130+", label: "Medicines" },
];

const Counter = () => {
  return (
    <section className="eh-stats-band">
      <div className="eh-container">
        <div className="eh-stats-grid">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className="eh-stat-icon">{s.icon}</div>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Counter;
