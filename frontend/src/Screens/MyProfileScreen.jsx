import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Form, Button, Table } from "react-bootstrap";
import {
  FaBoxOpen,
  FaCalendarCheck,
  FaTint,
  FaUser,
  FaComments,
  FaShoppingCart,
  FaArrowRight,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Message from "../components/Message";
import Loader, { TableSkeleton } from "../components/Loader";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import { useProfileMutation } from "../slices/usersApiSlice";
import { setCredentials } from "../slices/authSlice";
import { useGetMyOrdersQuery } from "../slices/ordersApiSlice";
import { useGetMyAppointmentsQuery } from "../slices/appointmentsApiSlice";
import { useGetMyRequestsQuery } from "../slices/requestbloodSlice";
import { formatDate, formatTaka, shortId } from "../utils/format";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("") || "U";

const MyProfileScreen = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [name, setName] = useState(userInfo?.name || "");
  const [email, setEmail] = useState(userInfo?.email || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const dispatch = useDispatch();
  const [updateProfile, { isLoading: loadingUpdate }] = useProfileMutation();

  const { data: orders = [], isLoading: loadingOrders, error: ordersError } = useGetMyOrdersQuery();
  const { data: appointments = [], isLoading: loadingAppts } = useGetMyAppointmentsQuery();
  const { data: requests = [], isLoading: loadingReqs } = useGetMyRequestsQuery();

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

  return (
    <div className="eh-container eh-page">
      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaUser /> My account
          </span>
          <h1>Dashboard</h1>
          <p>Manage your profile, orders, appointments and blood requests.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/cart" className="btn btn-light">
            <FaShoppingCart className="me-2" /> Cart
          </Link>
          <Link to="/chat" className="btn btn-soft">
            <FaComments className="me-2" /> Messages
          </Link>
        </div>
      </div>

      <div className="eh-stat-row">
        <div className="eh-stat-tile">
          <div className="eh-stat-value">{orders.length}</div>
          <div className="eh-stat-label">
            <FaBoxOpen /> Orders
          </div>
        </div>
        <div className="eh-stat-tile">
          <div className="eh-stat-value">{appointments.length}</div>
          <div className="eh-stat-label">
            <FaCalendarCheck /> Appointments
          </div>
        </div>
        <div className="eh-stat-tile">
          <div className="eh-stat-value">{requests.length}</div>
          <div className="eh-stat-label">
            <FaTint /> Blood requests
          </div>
        </div>
      </div>

      <div className="eh-dash-layout">
        <div className="eh-card eh-card-pad eh-profile-card">
          <span className="eh-avatar eh-avatar-lg mx-auto">{initials(userInfo?.name)}</span>
          <div className="eh-profile-name">{userInfo?.name}</div>
          <div className="eh-profile-role">{userInfo?.email}</div>

          <Form onSubmit={submitHandler} className="text-start">
            <Form.Group className="mb-3" controlId="profile-name">
              <Form.Label>Full name</Form.Label>
              <Form.Control
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="profile-email">
              <Form.Label>Email address</Form.Label>
              <Form.Control
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="profile-password">
              <Form.Label>New password</Form.Label>
              <Form.Control
                type="password"
                placeholder="Leave blank to keep current"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="profile-confirm-password">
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
        </div>

        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="eh-card-title">
                <FaBoxOpen style={{ color: "var(--eh-primary)" }} /> My orders
              </h2>
              <Link to="/Medicine" className="eh-feature-link">
                Shop medicines <FaArrowRight size={11} />
              </Link>
            </div>
            {loadingOrders ? (
              <Loader text="Loading orders…" size="sm" />
            ) : ordersError ? (
              <Message variant="danger">{ordersError?.data?.message || "Unable to load orders."}</Message>
            ) : orders.length === 0 ? (
              <EmptyState
                icon={<FaBoxOpen />}
                title="No orders yet"
                message="Your medicine orders will appear here."
                action={
                  <Link to="/Medicine" className="btn btn-primary btn-sm">
                    Start shopping
                  </Link>
                }
              />
            ) : (
              <div className="eh-table-responsive">
                <Table className="eh-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Date</th>
                      <th>Total</th>
                      <th>Paid</th>
                      <th>Delivered</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order._id}>
                        <td>
                          <span className="eh-id">{shortId(order._id)}</span>
                        </td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td className="fw-semibold">{formatTaka(order.totalPrice)}</td>
                        <td>
                          <StatusBadge ok={order.isPaid} okText="Paid" pendingText="Unpaid" />
                        </td>
                        <td>
                          <StatusBadge ok={order.isDelivered} okText="Delivered" pendingText="Processing" />
                        </td>
                        <td className="text-end">
                          <Link to={`/order/${order._id}`} className="btn btn-light btn-sm">
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="eh-card-title">
                <FaCalendarCheck style={{ color: "var(--eh-primary)" }} /> My appointments
              </h2>
              <Link to="/Doctor" className="eh-feature-link">
                Book a doctor <FaArrowRight size={11} />
              </Link>
            </div>
            {loadingAppts ? (
              <Loader text="Loading appointments…" size="sm" />
            ) : appointments.length === 0 ? (
              <EmptyState
                icon={<FaCalendarCheck />}
                title="No appointments yet"
                message="Book a doctor and your appointments will appear here."
                action={
                  <Link to="/Doctor" className="btn btn-primary btn-sm">
                    Find a doctor
                  </Link>
                }
              />
            ) : (
              <div className="eh-table-responsive">
                <Table className="eh-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Doctor</th>
                      <th>Chamber</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((a) => (
                      <tr key={a._id}>
                        <td>{formatDate(a.createdAt)}</td>
                        <td>{a.appointmentItems.map((i) => i.name).join(", ")}</td>
                        <td>{a.appointmentItems.map((i) => i.chamber).join(", ")}</td>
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
                  </tbody>
                </Table>
              </div>
            )}
          </div>

          <div className="eh-card eh-card-pad">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="eh-card-title">
                <FaTint style={{ color: "var(--eh-danger)" }} /> My blood requests
              </h2>
              <Link to="/requestblood" className="eh-feature-link">
                New request <FaArrowRight size={11} />
              </Link>
            </div>
            {loadingReqs ? (
              <TableSkeleton rows={2} />
            ) : requests.length === 0 ? (
              <EmptyState
                icon={<FaTint />}
                title="No blood requests yet"
                message="Need blood urgently? Submit a request and our team will find a donor."
                action={
                  <Link to="/requestblood" className="btn btn-primary btn-sm">
                    Request blood
                  </Link>
                }
              />
            ) : (
              <div className="eh-table-responsive">
                <Table className="eh-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Patient</th>
                      <th>Group</th>
                      <th>Hospital</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => {
                      const item = r.requestItems[0] || {};
                      return (
                        <tr key={r._id}>
                          <td>{formatDate(r.createdAt)}</td>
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

export default MyProfileScreen;
