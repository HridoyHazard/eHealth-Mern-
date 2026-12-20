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
      <h3>{doctor.name}</h3>
      <div className="eh-spec">{doctor.specialist}</div>
      <p className="eh-meta mb-1">{doctor.degree}</p>
      <p className="eh-meta mb-1 d-flex align-items-center gap-1 justify-content-center">
        <FaHospital /> {doctor.chamber}
      </p>
      <p className="eh-meta mb-3 d-flex align-items-center gap-1 justify-content-center">
        <FaClock /> {doctor.available}
      </p>
      <Link to={`/doctor/${doctor._id}`} className="btn btn-soft btn-sm mt-auto">
        View profile <FaArrowRight size={11} />
      </Link>
    </div>
  );
};

export default Doctor;
