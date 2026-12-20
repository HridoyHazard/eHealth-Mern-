import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "react-bootstrap";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaHospital,
  FaStethoscope,
  FaUser,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Message from "../../components/Message";
import AppointmentSteps from "../../components/AppointmentSteps";
import { useCreateAppointmentMutation } from "../../slices/appointmentsApiSlice";
import {
  cleardoctorInfo,
  clearAddress,
  clearDateNTime,
} from "../../slices/choiceSlice";
import { formatDateTime } from "../../utils/format";

const PlaceAppointmentScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const choice = useSelector((state) => state.choice);
  const { doctorInfo = [], Address = {}, DateTime = {} } = choice;

  const [createAppointment, { isLoading, error }] = useCreateAppointmentMutation();

  useEffect(() => {
    if (!doctorInfo.length) {
      navigate("/Doctor", { replace: true });
    } else if (!DateTime.dateTime) {
      navigate("/appointmentdate", { replace: true });
    } else if (!Address.address) {
      navigate("/appointmentaddress", { replace: true });
    }
  }, [doctorInfo.length, DateTime.dateTime, Address.address, navigate]);

  const placeAppointmentHandler = async () => {
    try {
      const res = await createAppointment({
        appointmentItems: doctorInfo.map((d) => ({ _id: d._id })),
        address: Address,
        time: DateTime.dateTime,
      }).unwrap();
      dispatch(clearDateNTime());
      dispatch(clearAddress());
      dispatch(cleardoctorInfo());
      toast.success("Appointment booked successfully");
      navigate(`/appointment/${res._id}`);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to book appointment. Please try another slot.");
    }
  };

  const cancelHandler = () => {
    dispatch(clearAddress());
    dispatch(cleardoctorInfo());
    dispatch(clearDateNTime());
    navigate("/Doctor");
  };

  if (!doctorInfo.length || !DateTime.dateTime || !Address.address) return null;

  return (
    <div className="eh-container eh-page">
      <AppointmentSteps steps={3} />

      <div className="eh-detail-layout">
        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaCalendarAlt style={{ color: "var(--eh-primary)" }} /> Appointment schedule
            </h2>
            <div className="eh-detail-row">
              <span className="label">
                <FaClock className="me-1" /> Date &amp; time
              </span>
              <span className="value">{formatDateTime(DateTime.dateTime)}</span>
            </div>
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaUser style={{ color: "var(--eh-primary)" }} /> Patient information
            </h2>
            <div className="eh-detail-row">
              <span className="label">Name</span>
              <span className="value">{Address.name}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Contact</span>
              <span className="value">{Address.contact}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Address</span>
              <span className="value">{Address.address}</span>
            </div>
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">Doctor</h2>
            {doctorInfo.map((item) => (
              <div key={item._id} className="d-flex gap-3 align-items-center">
                <img
                  src={item.image}
                  alt={item.name}
                  className="eh-doctor-photo"
                  style={{ width: 72, height: 72, marginBottom: 0, borderWidth: 3 }}
                />
                <div>
                  <Link to={`/doctor/${item._id}`} className="fw-bold d-block">
                    {item.name}
                  </Link>
                  <span className="eh-muted eh-text-sm d-block">
                    <FaStethoscope className="me-1" /> {item.specialist}
                  </span>
                  <span className="eh-muted eh-text-sm d-block">
                    <FaHospital className="me-1" /> {item.chamber} · {item.available}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="eh-card eh-card-pad">
          <h2 className="eh-card-title mb-3">Confirm appointment</h2>
          <p className="eh-muted eh-text-sm">
            Please review the details above. Our team will confirm your
            appointment shortly.
          </p>

          {error && (
            <Message variant="danger">{error?.data?.message || "Unable to book appointment."}</Message>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-100 mt-2"
            disabled={isLoading}
            onClick={placeAppointmentHandler}
          >
            {isLoading ? (
              "Booking…"
            ) : (
              <>
                <FaCheckCircle className="me-2" /> Place appointment
              </>
            )}
          </Button>
          <Button type="button" variant="light" className="w-100 mt-2" onClick={cancelHandler}>
            <FaArrowLeft className="me-2" /> Cancel and choose another doctor
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PlaceAppointmentScreen;
