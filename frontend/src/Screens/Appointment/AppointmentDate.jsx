import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft, FaCalendarAlt, FaClock, FaUserMd } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import AppointmentSteps from "../../components/AppointmentSteps";
import { saveDateTime } from "../../slices/choiceSlice";
import images01 from "../../images/appointment/appointment2.svg";

const AppointmentDate = () => {
  const choice = useSelector((state) => state.choice);
  const { DateTime = {}, doctorInfo = [] } = choice;

  const [selectedDate, setSelectedDate] = useState(DateTime.selectedDate || "");
  const [selectedTime, setSelectedTime] = useState(DateTime.selectedTime || "");

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const today = new Date().toISOString().split("T")[0];

  const doctor = doctorInfo[0];

  const submitHandler = (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime) {
      toast.warning("Please select both a date and a time");
      return;
    }
    const combined = new Date(`${selectedDate}T${selectedTime}`);
    if (Number.isNaN(combined.getTime())) {
      toast.error("Please choose a valid date and time");
      return;
    }
    if (combined.getTime() < Date.now()) {
      toast.error("Please choose a future date and time");
      return;
    }
    dispatch(
      saveDateTime({
        selectedDate,
        selectedTime,
        dateTime: combined.toISOString(),
      })
    );
    navigate("/appointmentaddress");
  };

  return (
    <div className="eh-container eh-page">
      <AppointmentSteps steps={1} />

      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="eh-card overflow-hidden eh-animate-in">
            <div className="row g-0">
              <div className="col-md-5 d-none d-md-flex align-items-center justify-content-center p-4" style={{ background: "var(--eh-primary-soft)" }}>
                <img src={images01} alt="Appointment booking" className="img-fluid" style={{ maxHeight: 300 }} />
              </div>
              <div className="col-md-7">
                <div className="eh-card-pad" style={{ padding: "2rem" }}>
                  <span className="eh-eyebrow">
                    <FaCalendarAlt /> Step 2 of 4
                  </span>
                  <h1 style={{ fontSize: "clamp(1.4rem, 2.4vw, 1.85rem)" }}>Pick a date &amp; time</h1>
                  {doctor && (
                    <p className="eh-muted mb-4 d-flex align-items-center gap-2">
                      <FaUserMd /> {doctor.name} · {doctor.available}
                    </p>
                  )}

                  <Form onSubmit={submitHandler}>
                    <div className="row g-3">
                      <div className="col-sm-6">
                        <Form.Group controlId="date">
                          <Form.Label>
                            <FaCalendarAlt className="me-1" /> Appointment date
                          </Form.Label>
                          <Form.Control
                            type="date"
                            min={today}
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            required
                          />
                        </Form.Group>
                      </div>
                      <div className="col-sm-6">
                        <Form.Group controlId="time">
                          <Form.Label>
                            <FaClock className="me-1" /> Appointment time
                          </Form.Label>
                          <Form.Control
                            type="time"
                            value={selectedTime}
                            onChange={(e) => setSelectedTime(e.target.value)}
                            required
                          />
                        </Form.Group>
                      </div>
                    </div>

                    {doctor?.available && (
                      <p className="eh-muted eh-text-sm mt-3 mb-0">
                        Doctor's chamber schedule: <strong>{doctor.available}</strong>. Please
                        choose a slot within the schedule.
                      </p>
                    )}

                    <div className="d-flex flex-wrap justify-content-between gap-2 mt-4">
                      <Button type="button" variant="light" onClick={() => navigate("/Doctor")}>
                        <FaArrowLeft className="me-2" /> Choose another doctor
                      </Button>
                      <Button type="submit" variant="primary">
                        Continue to patient info
                      </Button>
                    </div>
                  </Form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentDate;
