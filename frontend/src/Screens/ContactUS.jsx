import { useState } from "react";
import { Form, Button } from "react-bootstrap";
import {
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaPaperPlane,
  FaClock,
} from "react-icons/fa";
import { toast } from "react-toastify";
import images01 from "../images/undraw_message_sent_1030.svg";

const CONTACT_INFO = [
  { icon: <FaPhoneAlt />, label: "Call us", value: "+880 1700-000000", href: "tel:+8801700000000" },
  { icon: <FaEnvelope />, label: "Email", value: "support@ehealth.com", href: "mailto:support@ehealth.com" },
  { icon: <FaMapMarkerAlt />, label: "Location", value: "Sylhet, Bangladesh" },
  { icon: <FaClock />, label: "Hours", value: "24/7 emergency support" },
];

const ContactUS = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const submitHandler = (e) => {
    e.preventDefault();
    // Opens the user's email client with the message pre-filled.
    const subject = encodeURIComponent(`eHealth enquiry from ${form.name}`);
    const body = encodeURIComponent(`${form.message}\n\n— ${form.name} (${form.email})`);
    window.location.href = `mailto:support@ehealth.com?subject=${subject}&body=${body}`;
    toast.success("Opening your email app to send the message");
  };

  return (
    <div className="eh-container eh-page">
      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaPaperPlane /> We're here to help
          </span>
          <h1>Contact us</h1>
          <p>Questions about an order, appointment or blood request? Reach out any time.</p>
        </div>
      </div>

      <div className="row g-4 align-items-stretch">
        <div className="col-lg-5">
          <div className="eh-card eh-card-pad h-100">
            <div className="d-flex flex-column gap-3 mb-4">
              {CONTACT_INFO.map((c) => (
                <div key={c.label} className="d-flex align-items-center gap-3">
                  <span className="eh-feature-icon" style={{ width: 44, height: 44, fontSize: "1.05rem", marginBottom: 0, background: "var(--eh-primary-soft)", color: "var(--eh-primary-dark)" }}>
                    {c.icon}
                  </span>
                  <div>
                    <div className="eh-text-xs eh-muted">{c.label}</div>
                    {c.href ? (
                      <a href={c.href} className="fw-semibold">
                        {c.value}
                      </a>
                    ) : (
                      <span className="fw-semibold" style={{ color: "var(--eh-ink)" }}>
                        {c.value}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <img src={images01} alt="" className="img-fluid mt-auto" style={{ maxHeight: 220 }} />
          </div>
        </div>

        <div className="col-lg-7">
          <div className="eh-card eh-card-pad h-100">
            <h2 className="eh-card-title mb-1">Send a message</h2>
            <p className="eh-muted eh-text-sm mb-4">
              Fill in the form and we'll get back to you as soon as possible.
            </p>
            <Form onSubmit={submitHandler}>
              <div className="row g-3">
                <div className="col-md-6">
                  <Form.Group controlId="contact-name">
                    <Form.Label>Your name</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Full name"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </Form.Group>
                </div>
                <div className="col-md-6">
                  <Form.Group controlId="contact-email">
                    <Form.Label>Email address</Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </Form.Group>
                </div>
                <div className="col-12">
                  <Form.Group controlId="contact-message">
                    <Form.Label>Message</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={5}
                      placeholder="How can we help?"
                      value={form.message}
                      onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                      required
                    />
                  </Form.Group>
                </div>
              </div>
              <div className="d-flex justify-content-end mt-4">
                <Button type="submit" variant="primary" size="lg">
                  <FaPaperPlane className="me-2" /> Send message
                </Button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUS;
