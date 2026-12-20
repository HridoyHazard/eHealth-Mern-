import { FaQuoteLeft, FaStar } from "react-icons/fa";

const TESTIMONIALS = [
  {
    name: "Jahanara Ahmed",
    role: "Patient, Sylhet",
    text: "Booking an appointment took less than a minute and the doctor was wonderful. The reminders were really helpful.",
  },
  {
    name: "Dilara Begum",
    role: "Patient, Dhaka",
    text: "I ordered my mother's medicines at midnight and they arrived the next morning. Simple, reliable and affordable.",
  },
  {
    name: "Milon Ahmed",
    role: "Blood donor",
    text: "I found a donor for my uncle within minutes of posting a request. This platform genuinely saves lives.",
  },
];

const Testimonial = () => {
  return (
    <section className="eh-section">
      <div className="eh-container">
        <div className="text-center mb-5">
          <span className="eh-eyebrow">Testimonials</span>
          <h2 style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
            Loved by patients and donors
          </h2>
        </div>
        <div className="eh-testimonial-grid">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="eh-card eh-testimonial">
              <FaQuoteLeft className="eh-quote" />
              <p>{t.text}</p>
              <span className="eh-stars" aria-label="5 out of 5 stars">
                {[1, 2, 3, 4, 5].map((i) => (
                  <FaStar key={i} />
                ))}
              </span>
              <div className="eh-person">
                <span className="eh-avatar">{t.name.split(" ").map((n) => n[0]).join("")}</span>
                <div>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonial;
