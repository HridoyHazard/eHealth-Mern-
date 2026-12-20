import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft, FaArrowRight, FaTruck } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import CheckOutSteps from "../../components/CheckOutSteps.jsx";
import { saveShippingAddress } from "../../slices/cartSlice";

const CITIES = ["Dhaka", "Sylhet", "Chattogram", "Khulna", "Rajshahi", "Barisal", "Rangpur", "Mymensingh"];

const ShippingScreen = () => {
  const cart = useSelector((state) => state.cart);
  const { shippingAddress, cartItems } = cart;

  const [name, setName] = useState(shippingAddress?.name || "");
  const [address, setAddress] = useState(shippingAddress?.address || "");
  const [city, setCity] = useState(shippingAddress?.city || "");
  const [postalCode, setPostalCode] = useState(shippingAddress?.postalCode || "");
  const [contact, setContact] = useState(shippingAddress?.contact || "");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(saveShippingAddress({ name, address, city, postalCode, contact }));
    navigate("/payment");
  };

  return (
    <div className="eh-container eh-page">
      <CheckOutSteps value={1} />
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="eh-card eh-card-pad eh-animate-in">
            <span className="eh-eyebrow">
              <FaTruck /> Shipping details
            </span>
            <h1 style={{ fontSize: "clamp(1.5rem, 2.6vw, 2rem)" }}>Where should we deliver?</h1>
            <p className="eh-muted mb-4">
              {cartItems.length} item{cartItems.length === 1 ? "" : "s"} in your cart — medicines arrive at your doorstep.
            </p>

            <Form onSubmit={submitHandler}>
              <div className="row g-3">
                <div className="col-md-6">
                  <Form.Group controlId="name">
                    <Form.Label>Full name</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Recipient name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </Form.Group>
                </div>
                <div className="col-md-6">
                  <Form.Group controlId="contact">
                    <Form.Label>Contact number</Form.Label>
                    <Form.Control
                      type="tel"
                      placeholder="01XXXXXXXXX"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      autoComplete="tel"
                      required
                    />
                  </Form.Group>
                </div>
                <div className="col-12">
                  <Form.Group controlId="address">
                    <Form.Label>Street address</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="House, road, area"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      autoComplete="street-address"
                      required
                    />
                  </Form.Group>
                </div>
                <div className="col-md-6">
                  <Form.Group controlId="city">
                    <Form.Label>City</Form.Label>
                    <Form.Select value={city} onChange={(e) => setCity(e.target.value)} required>
                      <option value="">Select city</option>
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </div>
                <div className="col-md-6">
                  <Form.Group controlId="postalCode">
                    <Form.Label>Postal code</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. 3100"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      autoComplete="postal-code"
                      required
                    />
                  </Form.Group>
                </div>
              </div>

              <div className="d-flex flex-wrap justify-content-between gap-2 mt-4">
                <Button type="button" variant="light" onClick={() => navigate("/cart")}>
                  <FaArrowLeft className="me-2" /> Back to cart
                </Button>
                <Button type="submit" variant="primary">
                  Continue to payment <FaArrowRight className="ms-2" size={12} />
                </Button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShippingScreen;
