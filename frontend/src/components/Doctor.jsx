import { Link } from "react-router-dom";
import { FaClock, FaHospital, FaArrowRight } from "react-icons/fa";

const Doctor = ({ doctor }) => {
  return (
    <div className="eh-doctor-card">
      <img
        src={doctor.image}
        alt={doctor.name}
        className="eh-doctor-photo"
        loading="lazy"
      />
      <div className="eh-doctor-info">
        <h3>{doctor.name}</h3>
        <div className="eh-spec">{doctor.specialist}</div>
        <p className="eh-meta eh-degree">{doctor.degree}</p>
        <p className="eh-meta d-flex-center">
          <FaHospital /> <span>{doctor.chamber}</span>
        </p>
        <p className="eh-meta d-flex-center">
          <FaClock /> <span>{doctor.available}</span>
        </p>
      </div>
      <Link to={`/doctor/${doctor._id}`} className="btn btn-soft btn-sm eh-doctor-cta">
        View profile <FaArrowRight size={11} />
      </Link>
    </div>
  );
};

export default Doctor;
