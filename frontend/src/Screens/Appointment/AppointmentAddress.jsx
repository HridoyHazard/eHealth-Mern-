import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft, FaArrowRight, FaUser } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { saveAddress } from "../../slices/choiceSlice";
import AppointmentSteps from "../../components/AppointmentSteps";

const AppointmentAddress = () => {
  const choice = useSelector((state) => state.choice);
  const { Address = {} } = choice;

  const [name, setName] = useState(Address.name || "");
  const [address, setAddress] = useState(Address.address || "");
  const [contact, setContact] = useState(Address.contact || "");

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const submitHandler = (e) => {
    e.preventDefault();
    dispatch(saveAddress({ address, name, contact }));
    navigate("/placeappointment");
  };

  return (
    <div className="eh-container eh-page">
      <AppointmentSteps steps={2} />
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="eh-card eh-card-pad eh-animate-in">
            <span className="eh-eyebrow">
              <FaUser /> Step 3 of 4
            </span>
            <h1 style={{ fontSize: "clamp(1.4rem, 2.4vw, 1.85rem)" }}>Patient information</h1>
            <p className="eh-muted mb-4">
              Tell us who the appointment is for so the doctor can prepare.
            </p>

            <Form onSubmit={submitHandler}>
              <Form.Group className="mb-3" controlId="name">
                <Form.Label>Patient name</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Enter patient's full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="address">
                <Form.Label>Address</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="House, road, area"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-4" controlId="contact">
                <Form.Label>Contact number</Form.Label>
                <Form.Control
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  required
                />
              </Form.Group>

              <div className="d-flex flex-wrap justify-content-between gap-2">
                <Button type="button" variant="light" onClick={() => navigate("/appointmentdate")}>
                  <FaArrowLeft className="me-2" /> Back
                </Button>
                <Button type="submit" variant="primary">
                  Review appointment <FaArrowRight className="ms-2" size={12} />
                </Button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentAddress;
