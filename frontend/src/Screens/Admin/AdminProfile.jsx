import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Form, Button, Table } from "react-bootstrap";
import {
  FaBoxOpen,
  FaCalendarCheck,
  FaTint,
  FaUserShield,
  FaArrowRight,
  FaUsers,
  FaCapsules,
  FaUserMd,
  FaThLarge,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import StatusBadge from "../../components/StatusBadge";
import { useProfileMutation } from "../../slices/usersApiSlice";
import { setCredentials } from "../../slices/authSlice";
import { useGetOrdersQuery } from "../../slices/ordersApiSlice";
import { useGetAppointmentsQuery } from "../../slices/appointmentsApiSlice";
import { useGetRequestsQuery } from "../../slices/requestbloodSlice";
import { formatDate, formatTaka, shortId } from "../../utils/format";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("") || "A";

const AdminProfile = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [name, setName] = useState(userInfo?.name || "");
  const [email, setEmail] = useState(userInfo?.email || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const dispatch = useDispatch();
  const [updateProfile, { isLoading: loadingUpdate }] = useProfileMutation();

  const { data: orders = [], isLoading: loadingOrders, error: ordersError } = useGetOrdersQuery();
  const { data: appointments = [], isLoading: loadingAppts } = useGetAppointmentsQuery();
  const { data: requests = [], isLoading: loadingReqs } = useGetRequestsQuery();

  useEffect(() => {
    setName(userInfo?.name || "");
    setEmail(userInfo?.email || "");
  }, [userInfo?.name, userInfo?.email]);

  const submitHandler = async (e) => {
    e.preventDefault();
    if (password && password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (password && password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    try {
      const res = await updateProfile({
        name,
        email,
        ...(password ? { password } : {}),
      }).unwrap();
      dispatch(setCredentials({ ...userInfo, ...res }));
      setPassword("");
      setConfirmPassword("");
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to update profile");
    }
  };

  const pendingOrders = orders.filter((o) => !o.isDelivered).length;
  const pendingAppointments = appointments.filter((a) => !a.isApproved).length;
  const pendingRequests = requests.filter((r) => !r.isApproved).length;

  return (
    <div className="eh-container eh-page">
      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaUserShield /> Admin console
          </span>
          <h1>Admin dashboard</h1>
          <p>Monitor orders, appointments and blood requests at a glance.</p>
        </div>
        <Link to="/admin/orderlist" className="btn btn-primary">
          <FaThLarge className="me-2" /> Manage everything
        </Link>
      </div>

      <div className="eh-stat-row" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
        <div className="eh-stat-tile">
          <div className="eh-stat-value">{orders.length}</div>
          <div className="eh-stat-label">
            <FaBoxOpen /> Orders · {pendingOrders} open
          </div>
        </div>
        <div className="eh-stat-tile">
          <div className="eh-stat-value">{appointments.length}</div>
          <div className="eh-stat-label">
            <FaCalendarCheck /> Appointments · {pendingAppointments} pending
          </div>
        </div>
        <div className="eh-stat-tile">
          <div className="eh-stat-value">{requests.length}</div>
          <div className="eh-stat-label">
            <FaTint /> Blood requests · {pendingRequests} pending
          </div>
        </div>
      </div>

      <div className="eh-dash-layout">
        <div className="eh-card eh-card-pad eh-profile-card">
          <span className="eh-avatar eh-avatar-lg mx-auto">{initials(userInfo?.name)}</span>
          <div className="eh-profile-name">{userInfo?.name}</div>
          <div className="eh-profile-role">Administrator</div>

          <Form onSubmit={submitHandler} className="text-start">
            <Form.Group className="mb-3" controlId="admin-name">
              <Form.Label>Full name</Form.Label>
              <Form.Control type="text" value={name} onChange={(e) => setName(e.target.value)} required />
            </Form.Group>
            <Form.Group className="mb-3" controlId="admin-email">
              <Form.Label>Email address</Form.Label>
              <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Form.Group>
            <Form.Group className="mb-3" controlId="admin-password">
              <Form.Label>New password</Form.Label>
              <Form.Control
                type="password"
                placeholder="Leave blank to keep current"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="admin-confirm-password">
              <Form.Label>Confirm new password</Form.Label>
              <Form.Control
                type="password"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Form.Group>
            <Button type="submit" variant="primary" className="w-100" disabled={loadingUpdate}>
              {loadingUpdate ? "Saving…" : "Update profile"}
            </Button>
          </Form>

          <hr className="eh-divider" />
          <div className="d-grid gap-2 text-start">
            <Link to="/admin/medicinelist" className="btn btn-light btn-sm">
              <FaCapsules className="me-2" /> Medicines
            </Link>
            <Link to="/admin/doctorlist" className="btn btn-light btn-sm">
              <FaUserMd className="me-2" /> Doctors
            </Link>
            <Link to="/admin/bloodlist" className="btn btn-light btn-sm">
              <FaTint className="me-2" /> Blood donors
            </Link>
            <Link to="/admin/userlist" className="btn btn-light btn-sm">
              <FaUsers className="me-2" /> Users
            </Link>
          </div>
        </div>

        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="eh-card-title">
                <FaBoxOpen style={{ color: "var(--eh-primary)" }} /> Recent orders
              </h2>
              <Link to="/admin/orderlist" className="eh-feature-link">
                View all <FaArrowRight size={11} />
              </Link>
            </div>
            {loadingOrders ? (
              <Loader text="Loading orders…" size="sm" />
            ) : ordersError ? (
              <Message variant="danger">{ordersError?.data?.message || "Unable to load orders."}</Message>
            ) : (
              <div className="eh-table-responsive">
                <Table className="eh-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Total</th>
                      <th>Paid</th>
                      <th>Delivered</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order._id}>
                        <td>
                          <span className="eh-id">{shortId(order._id)}</span>
                        </td>
                        <td>{order.user?.name || "—"}</td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td className="fw-semibold">{formatTaka(order.totalPrice)}</td>
                        <td>
                          <StatusBadge ok={order.isPaid} okText="Paid" pendingText="Unpaid" />
                        </td>
                        <td>
                          <StatusBadge ok={order.isDelivered} okText="Delivered" pendingText="Open" />
                        </td>
                        <td className="text-end">
                          <Link to={`/order/${order._id}`} className="btn btn-light btn-sm">
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="text-center eh-muted py-4">
                          No orders yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </div>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="eh-card-title">
                <FaCalendarCheck style={{ color: "var(--eh-primary)" }} /> Recent appointments
              </h2>
              <Link to="/admin/appointmentlist" className="eh-feature-link">
                View all <FaArrowRight size={11} />
              </Link>
            </div>
            {loadingAppts ? (
              <Loader text="Loading appointments…" size="sm" />
            ) : (
              <div className="eh-table-responsive">
                <Table className="eh-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Booked</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.slice(0, 5).map((a) => (
                      <tr key={a._id}>
                        <td>{a.user?.name || a.address?.name || "—"}</td>
                        <td>{a.appointmentItems.map((i) => i.name).join(", ")}</td>
                        <td>{formatDate(a.createdAt)}</td>
                        <td>
                          <StatusBadge ok={a.isApproved} okText="Approved" pendingText="Pending" />
                        </td>
                        <td className="text-end">
                          <Link to={`/appointment/${a._id}`} className="btn btn-light btn-sm">
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {appointments.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center eh-muted py-4">
                          No appointments yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </div>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="eh-card-title">
                <FaTint style={{ color: "var(--eh-danger)" }} /> Recent blood requests
              </h2>
              <Link to="/admin/requestlist" className="eh-feature-link">
                View all <FaArrowRight size={11} />
              </Link>
            </div>
            {loadingReqs ? (
              <Loader text="Loading requests…" size="sm" />
            ) : (
              <div className="eh-table-responsive">
                <Table className="eh-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Group</th>
                      <th>Hospital</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.slice(0, 5).map((r) => {
                      const item = r.requestItems[0] || {};
                      return (
                        <tr key={r._id}>
                          <td>{item.name}</td>
                          <td>
                            <span className="eh-badge eh-badge-danger">{item.group}</span>
                          </td>
                          <td>{item.hospital}</td>
                          <td>
                            <StatusBadge ok={r.isApproved} okText="Approved" pendingText="Pending" />
                          </td>
                          <td className="text-end">
                            <Link to={`/request/${r._id}`} className="btn btn-light btn-sm">
                              Details
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                    {requests.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center eh-muted py-4">
                          No blood requests yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfile;
