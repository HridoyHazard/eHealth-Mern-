import { Link } from "react-router-dom";
import { FaMapMarkerAlt, FaUser, FaCalendarAlt } from "react-icons/fa";

const Blood = ({ blood }) => {
  return (
    <Link to={`/blood/${blood._id}`} className="eh-donor-card text-decoration-none">
      <div className="eh-donor-top">
        <img src={blood.image} alt={blood.name} className="eh-donor-photo" loading="lazy" />
        <div className="eh-donor-info">
          <h3>{blood.name}</h3>
          <p className="eh-donor-addr">
            <FaMapMarkerAlt /> <span>{blood.address}</span>
          </p>
        </div>
        <span className="eh-blood-chip" title={`Blood group ${blood.group}`}>
          {blood.group}
        </span>
      </div>
      <div className="eh-donor-meta">
        <span>
          <FaUser /> Age {blood.age}
        </span>
        <span>
          <FaCalendarAlt /> Last donated {blood.lastdonate}
        </span>
      </div>
    </Link>
  );
};

export default Blood;
