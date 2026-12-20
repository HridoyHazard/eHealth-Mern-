import { Link } from "react-router-dom";
import { FaMapMarkerAlt } from "react-icons/fa";

const Blood = ({ blood }) => {
  return (
    <Link to={`/blood/${blood._id}`} className="eh-donor-card text-decoration-none">
      <img src={blood.image} alt={blood.name} className="eh-donor-photo" loading="lazy" />
      <div className="flex-grow-1 min-w-0">
        <h3 className="text-truncate">{blood.name}</h3>
        <p className="d-flex align-items-center gap-1 text-truncate">
          <FaMapMarkerAlt /> {blood.address}
        </p>
        <p>
          Age {blood.age} · Last donated {blood.lastdonate}
        </p>
      </div>
      <span className="eh-blood-chip" title={`Blood group ${blood.group}`}>
        {blood.group}
      </span>
    </Link>
  );
};

export default Blood;
