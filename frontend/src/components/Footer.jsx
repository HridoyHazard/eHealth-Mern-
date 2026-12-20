import { Link } from "react-router-dom";
import {
  FaHeartbeat,
  FaFacebookF,
  FaTwitter,
  FaInstagram,
  FaLinkedinIn,
  FaCapsules,
  FaUserMd,
  FaTint,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
} from "react-icons/fa";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="eh-footer">
      <div className="eh-container">
        <div className="eh-footer-grid">
          <div>
            <Link to="/" className="eh-footer-brand">
              <span className="eh-brand-mark">
                <FaHeartbeat />
              </span>
              eHealth
            </Link>
            <p>
              A complete healthcare platform for buying medicines, booking
              doctor appointments and connecting blood donors with patients in
              minutes.
            </p>
            <div className="eh-footer-social">
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
                <FaFacebookF />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter">
                <FaTwitter />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
                <FaInstagram />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn">
                <FaLinkedinIn />
              </a>
            </div>
          </div>

          <div>
            <h5>Services</h5>
            <Link to="/Medicine">
              <FaCapsules /> Online Pharmacy
            </Link>
            <br />
            <Link to="/Doctor">
              <FaUserMd /> Doctor Appointments
            </Link>
            <br />
            <Link to="/Blood">
              <FaTint /> Blood Donation
            </Link>
            <br />
            <Link to="/requestblood">Request Blood</Link>
          </div>

          <div>
            <h5>Company</h5>
            <Link to="/Aboutus">
              About Us
            </Link>
            <br />
            <Link to="/Contactus">Contact Us</Link>
            <br />
            <Link to="/login">Sign In</Link>
            <br />
            <Link to="/register">Create Account</Link>
          </div>

          <div>
            <h5>Get in touch</h5>
            <a href="tel:+8801700000000">
              <FaPhoneAlt /> +880 1700-000000
            </a>
            <br />
            <a href="mailto:support@ehealth.com">
              <FaEnvelope /> support@ehealth.com
            </a>
            <br />
            <a href="https://maps.google.com" target="_blank" rel="noreferrer">
              <FaMapMarkerAlt /> Sylhet, Bangladesh
            </a>
          </div>
        </div>

        <div className="eh-footer-bottom">
          <span>&copy; {currentYear} eHealth. All rights reserved.</span>
          <span>Built with care for better healthcare.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
