import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "react-bootstrap";
import { FaSyncAlt, FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";
import { toast } from "react-toastify";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import Loader from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";
import { formatDate, formatTaka } from "../../utils/format";
import {
  useGetBillingQuery,
  useRenewBillingMutation,
} from "../../slices/workspaceApiSlice";

const UsageBar = ({ label, used, max }) => {
  const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between eh-text-sm">
        <span>{label}</span>
        <span className="eh-muted">
          {used} / {max}
        </span>
      </div>
      <div className="eh-ws-usage" role="presentation">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const Billing = () => {
  const [searchParams] = useSearchParams();
  const { data, isLoading, error } = useGetBillingQuery();
  const [renewBilling, { isLoading: renewing }] = useRenewBillingMutation();

  useEffect(() => {
    const status = searchParams.get("status");
    if (status === "paid") toast.success("Subscription renewed. Thank you!");
    else if (status === "failed") toast.error("Payment failed. You have not been charged.");
    else if (status === "cancelled") toast.info("Payment cancelled.");
  }, [searchParams]);

  if (isLoading) return <Loader text="Loading billing..." />;
  if (error) {
    return (
      <Message variant="danger">
        {error?.data?.message || "Unable to load billing."}
      </Message>
    );
  }

  const renewHandler = async () => {
    try {
      const res = await renewBilling().unwrap();
      if (res?.payment_url) {
        window.location.assign(res.payment_url);
      } else {
        toast.error("Payment gateway did not return a payment URL");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Unable to start renewal");
    }
  };

  const statusLabel = {
    trialing: "Trial",
    active: "Active",
    expired: "Expired",
  }[data.subscriptionStatus] || data.subscriptionStatus;

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Billing"
        subtitle="Your subscription plan, usage and payment history."
      />

      {data.isExpired && (
        <Message variant="warning">
          <strong><FaExclamationTriangle className="me-1" /> Your subscription has expired.</strong>{" "}
          Renew below to publish your medicines and unlock workspace changes again.
        </Message>
      )}

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="eh-card eh-card-pad h-100">
            <h2 className="eh-card-title mb-3">Subscription</h2>
            <dl className="row mb-0">
              <dt className="col-5">Plan</dt>
              <dd className="col-7 text-capitalize">
                {data.plan} ({formatTaka(data.limits.price)} /{" "}
                {data.plan === "basic" ? "30 days" : "14-day trial"})
              </dd>
              <dt className="col-5">Status</dt>
              <dd className="col-7">
                <span
                  className={`eh-ws-state ${
                    data.isExpired
                      ? "eh-ws-state-expired"
                      : data.plan === "trial"
                        ? "eh-ws-state-trial"
                        : "eh-ws-state-active"
                  }`}
                >
                  {data.isExpired ? <FaExclamationTriangle /> : <FaCheckCircle />} {statusLabel}
                </span>
              </dd>
              <dt className="col-5">
                {data.plan === "trial" ? "Trial ends" : "Current period ends"}
              </dt>
              <dd className="col-7">
                {formatDate(data.effectiveEnd) || "—"}
                {data.isExpired ? " (expired)" : ""}
              </dd>
            </dl>
            <Button
              type="button"
              variant="primary"
              className="mt-4"
              disabled={renewing}
              onClick={renewHandler}
            >
              <FaSyncAlt className="me-2" />
              {renewing
                ? "Starting payment..."
                : `Renew — ${formatTaka(data.limits.price)} for 30 days`}
            </Button>
            <p className="eh-ws-strip-note mt-3 mb-0">
              You pay securely through AamarPay (bKash, Nagad, Rocket, cards). Any
              remaining trial days are kept and added before the new 30 days.
            </p>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="eh-card eh-card-pad h-100">
            <h2 className="eh-card-title mb-3">Plan usage</h2>
            <UsageBar
              label="Medicines"
              used={data.usage.medicines}
              max={data.limits.maxMedicines}
            />
            <UsageBar label="Staff seats" used={data.usage.staff} max={data.limits.maxStaff} />
            <p className="eh-ws-strip-note mb-0">
              Need more room? Higher limits are available on a custom plan — contact
              support.
            </p>
          </div>
        </div>
      </div>

      <div className="eh-card eh-card-pad mt-4">
        <h2 className="eh-card-title mb-3">Payment history</h2>
        {data.payments?.length === 0 ? (
          <p className="eh-muted mb-0">No payments yet.</p>
        ) : (
          <div className="eh-ws-scroll">
            <table className="eh-ws-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Paid until</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((p, idx) => (
                  <tr key={p._id || `${p.createdAt}-${idx}`}>
                    <td>{formatDate(p.createdAt)}</td>
                    <td>{formatTaka(p.amount)}</td>
                    <td>
                      <StatusBadge
                        ok={p.status === "paid"}
                        okText="Paid"
                        pendingText={p.status === "failed" ? "Failed" : "Pending"}
                      />
                    </td>
                    <td>{formatDate(p.extendedUntil) || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default Billing;
