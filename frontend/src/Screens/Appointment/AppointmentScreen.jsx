import { Link, useParams } from "react-router-dom";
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
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Message from "../../components/Message";
import Loader from "../../components/Loader";
import {
  useGetAppointmentDetailsQuery,
  useApproveAppointmentMutation,
} from "../../slices/appointmentsApiSlice";
import { formatDate, formatDateTime, shortId } from "../../utils/format";

const AppointmentScreen = () => {
  const { id: appointmentId } = useParams();
  const { data: appointment, isLoading, error } = useGetAppointmentDetailsQuery(appointmentId);
  const [approveAppointment, { isLoading: loadingApprove }] = useApproveAppointmentMutation();
  const { userInfo } = useSelector((state) => state.auth);

  const approveHandler = async () => {
    try {
      await approveAppointment(appointmentId).unwrap();
      toast.success("Appointment approved");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to approve appointment");
    }
  };

  if (isLoading) return <Loader text="Loading appointment…" />;

  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">{error?.data?.message || "Appointment not found."}</Message>
        <Link to="/myprofile" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="eh-container eh-page">
      <Link to={userInfo?.isAdmin ? "/admin/appointmentlist" : "/myprofile"} className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back
      </Link>

      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaCalendarAlt /> Appointment {shortId(appointment._id)}
          </span>
          <h1>Appointment details</h1>
          <p>Booked on {formatDate(appointment.createdAt)}</p>
        </div>
        <span className={`eh-badge ${appointment.isApproved ? "eh-badge-success" : "eh-badge-warning"}`} style={{ fontSize: "0.85rem", padding: "0.5rem 0.9rem" }}>
          {appointment.isApproved ? <FaCheckCircle /> : <FaClock />}
          {appointment.isApproved ? `Approved ${formatDate(appointment.ApprovedAt)}` : "Pending approval"}
        </span>
      </div>

      <div className="eh-detail-layout">
        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaCalendarAlt style={{ color: "var(--eh-primary)" }} /> Schedule
            </h2>
            <div className="eh-detail-row">
              <span className="label">Date &amp; time</span>
              <span className="value">{formatDateTime(appointment.time)}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Patient</span>
              <span className="value">{appointment.address?.name || appointment.user?.name}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Contact</span>
              <span className="value">{appointment.address?.contact}</span>
            </div>
            <div className="eh-detail-row">
              <span className="label">Address</span>
              <span className="value">{appointment.address?.address}</span>
            </div>
            {appointment.user?.email && (
              <div className="eh-detail-row">
                <span className="label">Email</span>
                <span className="value">{appointment.user.email}</span>
              </div>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">Doctor</h2>
            {appointment.appointmentItems.map((item, index) => (
              <div key={index} className="d-flex gap-3 align-items-center">
                <img
                  src={item.image}
                  alt={item.name}
                  className="eh-doctor-photo"
                  style={{ width: 72, height: 72, marginBottom: 0, borderWidth: 3 }}
                />
                <div>
                  <Link to={`/doctor/${item.doctor}`} className="fw-bold d-block">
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
          <h2 className="eh-card-title mb-3">Status</h2>
          {appointment.isApproved ? (
            <Message variant="success">
              Approved on {formatDate(appointment.ApprovedAt)}. Please arrive 10
              minutes before your scheduled time.
            </Message>
          ) : (
            <Message variant="warning">
              Your appointment is waiting for confirmation from our team.
            </Message>
          )}

          {userInfo?.isAdmin && !appointment.isApproved && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-100 mt-2"
              disabled={loadingApprove}
              onClick={approveHandler}
            >
              {loadingApprove ? "Approving…" : "Mark as approved"}
            </Button>
          )}

          <div className="eh-detail-row mt-3">
            <span className="label">
              <FaUser className="me-1" /> Booked by
            </span>
            <span className="value">{appointment.user?.name || "—"}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentScreen;
