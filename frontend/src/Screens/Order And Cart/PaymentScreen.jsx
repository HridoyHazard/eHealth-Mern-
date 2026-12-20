import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft, FaArrowRight, FaCcPaypal, FaMobileAlt, FaCheckCircle } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import CheckOutSteps from "../../components/CheckOutSteps.jsx";
import { savePaymentMethod } from "../../slices/cartSlice";

const METHODS = [
  {
    value: "PayPal",
    title: "PayPal / Credit card",
    description: "Pay securely with your PayPal account or any major credit or debit card.",
    icon: <FaCcPaypal />,
    tone: { background: "#eff6ff", color: "#1d4ed8" },
  },
  {
    value: "AamarPay",
    title: "AamarPay",
    description: "Pay with bKash, Nagad, Rocket, cards and other local methods via AamarPay.",
    icon: <FaMobileAlt />,
    tone: { background: "#fff1f2", color: "#e11d48" },
  },
];

const PaymentScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector((state) => state.cart);
  const { shippingAddress, paymentMethod: savedMethod } = cart;
  const [paymentMethod, setPaymentMethod] = useState(savedMethod || "PayPal");

  useEffect(() => {
    if (!shippingAddress?.address) navigate("/shipping", { replace: true });
  }, [navigate, shippingAddress]);

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(savePaymentMethod(paymentMethod));
    navigate("/placeorder");
  };

  return (
    <div className="eh-container eh-page">
      <CheckOutSteps value={2} />
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="eh-card eh-card-pad eh-animate-in">
            <h1 style={{ fontSize: "clamp(1.5rem, 2.6vw, 2rem)" }}>Payment method</h1>
            <p className="eh-muted mb-4">Choose how you'd like to pay. All transactions are secure.</p>

            <Form onSubmit={submitHandler}>
              <div className="row g-3">
                {METHODS.map((m) => {
                  const active = paymentMethod === m.value;
                  return (
                    <div className="col-md-6" key={m.value}>
                      <label
                        className="eh-card eh-card-pad d-flex gap-3 align-items-start h-100"
                        style={{
                          cursor: "pointer",
                          borderColor: active ? "var(--eh-primary)" : undefined,
                          boxShadow: active ? "var(--eh-ring)" : undefined,
                          transition: "all .15s ease",
                        }}
                      >
                        <Form.Check
                          type="radio"
                          name="paymentMethod"
                          id={m.value}
                          value={m.value}
                          checked={active}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="mt-1"
                        />
                        <span className="eh-feature-icon" style={{ ...m.tone, width: 44, height: 44, fontSize: "1.2rem", marginBottom: 0 }}>
                          {m.icon}
                        </span>
                        <span>
                          <strong className="d-block" style={{ color: "var(--eh-ink)" }}>
                            {m.title}
                          </strong>
                          <span className="eh-muted eh-text-sm">{m.description}</span>
                          {active && (
                            <span className="d-block eh-text-xs mt-1" style={{ color: "var(--eh-primary-dark)", fontWeight: 700 }}>
                              <FaCheckCircle className="me-1" /> Selected
                            </span>
                          )}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>

              <div className="d-flex flex-wrap justify-content-between gap-2 mt-4">
                <Button type="button" variant="light" onClick={() => navigate("/shipping")}>
                  <FaArrowLeft className="me-2" /> Back to shipping
                </Button>
                <Button type="submit" variant="primary">
                  Review order <FaArrowRight className="ms-2" size={12} />
                </Button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentScreen;
