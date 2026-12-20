import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaClock,
  FaPhoneAlt,
  FaTint,
} from "react-icons/fa";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Message from "../../components/Message";
import Loader from "../../components/Loader";
import {
  useGetRequestDetailsQuery,
  useApproveRequestMutation,
  useDonorNumberMutation,
} from "../../slices/requestbloodSlice";
import { formatDate, shortId } from "../../utils/format";

const RequestBloodScreen = () => {
  const { id: requestId } = useParams();
  const [donorNumber, setDonorNumber] = useState("");
  const [addDonorNumber, { isLoading: loadingNumber }] = useDonorNumberMutation();
  const [approveRequest, { isLoading: loadingApprove }] = useApproveRequestMutation();
  const { data: request, isLoading, error } = useGetRequestDetailsQuery(requestId);
  const { userInfo } = useSelector((state) => state.auth);

  const approveHandler = async () => {
    if (!donorNumber.trim()) {
      toast.error("Please enter the available donor's number");
      return;
    }
    if (donorNumber.trim().length < 11) {
      toast.error("Please enter a valid 11-digit phone number");
      return;
    }
    try {
      await addDonorNumber({ availableDonor: donorNumber.trim(), id: requestId }).unwrap();
      if (!request.isApproved) await approveRequest(requestId).unwrap();
      setDonorNumber("");
      toast.success("Request approved and donor number shared");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to approve request.");
    }
  };

  if (isLoading) return <Loader text="Loading request…" />;

  if (error) {
    return (
      <div className="eh-container eh-page">
        <Message variant="danger">{error?.data?.message || "Request not found."}</Message>
        <Link to="/Blood" className="btn btn-light">
          <FaArrowLeft className="me-2" /> Back to blood donors
        </Link>
      </div>
    );
  }

  const item = request.requestItems[0] || {};

  return (
    <div className="eh-container eh-page">
      <Link to={userInfo?.isAdmin ? "/admin/requestlist" : "/myprofile"} className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back
      </Link>

      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaTint /> Blood request {shortId(request._id)}
          </span>
          <h1>Request summary</h1>
          <p>Submitted on {formatDate(request.createdAt)}</p>
        </div>
        <span className={`eh-badge ${request.isApproved ? "eh-badge-success" : "eh-badge-warning"}`} style={{ fontSize: "0.85rem", padding: "0.5rem 0.9rem" }}>
          {request.isApproved ? <FaCheckCircle /> : <FaClock />}
          {request.isApproved ? "Approved" : "Pending approval"}
        </span>
      </div>

      <div className="eh-detail-layout">
        <div className="eh-card eh-card-pad">
          <h2 className="eh-card-title mb-3">Patient &amp; request details</h2>
          <div className="eh-detail-row">
            <span className="label">Patient name</span>
            <span className="value">{item.name || "—"}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Age</span>
            <span className="value">{item.age || "—"}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Blood group</span>
            <span className="value">
              <span className="eh-blood-chip" style={{ minWidth: 40, height: 32, fontSize: "0.85rem" }}>
                {item.group || "—"}
              </span>
            </span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Required date</span>
            <span className="value">{formatDate(item.date)}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Units needed</span>
            <span className="value">{item.unit || "—"}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Contact</span>
            <span className="value">{item.contact || "—"}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Hospital</span>
            <span className="value">{item.hospital || "—"}</span>
          </div>
        </div>

        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">Status</h2>
            {request.isApproved ? (
              <Message variant="success">
                Approved on {formatDate(request.ApprovedAt)}
              </Message>
            ) : (
              <Message variant="warning">
                Our team is reviewing your request. Approved requests are
                usually handled within a few minutes.
              </Message>
            )}

            {request.availableDonor?.length > 0 && (
              <>
                <h3 className="eh-card-title mt-3 mb-2" style={{ fontSize: "0.95rem" }}>
                  Available donor numbers
                </h3>
                {request.availableDonor.map((d, index) => (
                  <a
                    key={index}
                    href={`tel:${d.number}`}
                    className="eh-card eh-card-pad d-flex align-items-center gap-2 mb-2"
                    style={{ padding: "0.75rem 1rem" }}
                  >
                    <span className="eh-feature-icon" style={{ width: 36, height: 36, fontSize: "0.9rem", marginBottom: 0, background: "var(--eh-success-soft)", color: "var(--eh-success)" }}>
                      <FaPhoneAlt />
                    </span>
                    <strong>{d.number}</strong>
                  </a>
                ))}
              </>
            )}
          </div>

          {userInfo?.isAdmin && !request.isApproved && (
            <div className="eh-card eh-card-pad">
              <h2 className="eh-card-title mb-3">Approve request</h2>
              <p className="eh-muted eh-text-sm">
                Attach an available donor's phone number to approve this request.
              </p>
              <Form
                onSubmit={(e) => {
                  e.preventDefault();
                  approveHandler();
                }}
              >
                <Form.Group className="mb-3" controlId="donorNumber">
                  <Form.Label>Available donor number</Form.Label>
                  <Form.Control
                    type="tel"
                    value={donorNumber}
                    onChange={(e) => setDonorNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                  />
                </Form.Group>
                <Button type="submit" variant="primary" className="w-100" disabled={loadingNumber || loadingApprove}>
                  {loadingNumber || loadingApprove ? "Approving…" : "Mark as approved"}
                </Button>
              </Form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequestBloodScreen;
