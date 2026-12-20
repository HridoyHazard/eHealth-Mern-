import { Link } from "react-router-dom";
import { FaArrowRight, FaPills } from "react-icons/fa";
import doctor from "../images/5790-removebg.png";

const MakeAppointment = () => {
  return (
    <section className="eh-section-sm">
      <div className="eh-container">
        <div className="eh-promo">
          <div>
            <span className="eh-eyebrow" style={{ background: "rgba(255,255,255,.12)", color: "#99f6e4", borderColor: "rgba(255,255,255,.18)" }}>
              <FaPills /> Online pharmacy
            </span>
            <h2>Order medicines today, delivered with care.</h2>
            <p>
              Every kind of medicine is available at the best price — with
              secure PayPal and AamarPay checkout and fast home delivery.
            </p>
            <Link to="/Medicine" className="btn btn-light btn-lg">
              Browse medicines <FaArrowRight className="ms-2" size={13} />
            </Link>
          </div>
          <img src={doctor} alt="Friendly doctor" loading="lazy" />
        </div>
      </div>
    </section>
  );
};

export default MakeAppointment;
