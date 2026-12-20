import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FaCheckCircle, FaTimesCircle, FaReceipt } from "react-icons/fa";
import { formatDate } from "../utils/format";

const Success = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(6);

  const payment = useMemo(
    () => ({
      cus_name: params.get("cus_name") || "—",
      pay_status: params.get("pay_status") || "Unknown",
      amount: params.get("amount") || "—",
      pay_time: params.get("pay_time") || "",
      cus_phone: params.get("cus_phone") || "—",
      currency: params.get("currency") || "BDT",
      orderId: params.get("opt_a") || "",
    }),
    [params]
  );

  const paid = payment.pay_status === "Successful";

  useEffect(() => {
    if (!payment.orderId) return;
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer);
          navigate(`/order/${payment.orderId}`, { replace: true });
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [payment.orderId, navigate]);

  return (
    <div className="eh-container eh-page">
      <div className="eh-card eh-card-pad mx-auto text-center" style={{ maxWidth: 560, marginTop: "2rem" }}>
        <div
          className="eh-empty-icon"
          style={
            paid
              ? { background: "var(--eh-success-soft)", color: "var(--eh-success)" }
              : { background: "var(--eh-danger-soft)", color: "var(--eh-danger)" }
          }
        >
          {paid ? <FaCheckCircle /> : <FaTimesCircle />}
        </div>
        <h1 className="mb-1" style={{ fontSize: "1.6rem" }}>
          {paid ? "Payment successful" : "Payment not completed"}
        </h1>
        <p className="eh-muted">
          {paid
            ? "Thank you for your order. A confirmation is shown below."
            : "Your payment was not completed. You can retry from the order page."}
        </p>

        <div className="eh-card eh-card-pad text-start mt-4" style={{ background: "#f8fafc" }}>
          <div className="eh-detail-row">
            <span className="label">Name</span>
            <span className="value">{payment.cus_name}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Phone</span>
            <span className="value">{payment.cus_phone}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Status</span>
            <span className={`eh-badge ${paid ? "eh-badge-success" : "eh-badge-danger"}`}>
              {payment.pay_status}
            </span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Amount</span>
            <span className="value">
              {payment.amount} {payment.currency}
            </span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Pay time</span>
            <span className="value">
              {payment.pay_time ? formatDate(payment.pay_time) : "—"}
            </span>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 justify-content-center mt-4">
          {payment.orderId && (
            <Link to={`/order/${payment.orderId}`} className="btn btn-primary">
              <FaReceipt className="me-2" /> View order
            </Link>
          )}
          <Link to="/Medicine" className="btn btn-light">
            Continue shopping
          </Link>
        </div>
        {payment.orderId && (
          <p className="eh-muted eh-text-xs mt-3 mb-0">
            Redirecting to your order in {countdown}s…
          </p>
        )}
      </div>
    </div>
  );
};

export default Success;
