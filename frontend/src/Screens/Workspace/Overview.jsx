import { Link, useOutletContext } from "react-router-dom";
import { FaPills, FaBoxOpen, FaCalendarAlt, FaPlus } from "react-icons/fa";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import { formatDate } from "../../utils/format";
import { useGetWorkspaceOverviewQuery } from "../../slices/workspaceApiSlice";

const Overview = () => {
  const { isPending, isExpired } = useOutletContext();
  const { data, isLoading, error } = useGetWorkspaceOverviewQuery();

  if (isLoading) return <Loader text="Loading overview..." />;
  if (error) {
    return (
      <Message variant="danger">
        {error?.data?.message || "Unable to load overview."}
      </Message>
    );
  }

  const subText = isPending
    ? "Not started"
    : data?.effectiveEnd
      ? `${formatDate(data.effectiveEnd)}${isExpired ? " (expired)" : ""}`
      : "—";

  return (
    <>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="eh-card eh-ws-stat">
            <div className="eh-ws-stat-value">{data?.medicines ?? 0}</div>
            <div className="eh-ws-stat-label">
              <FaPills className="me-1" /> Medicines listed
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="eh-card eh-ws-stat">
            <div className="eh-ws-stat-value">{data?.pendingOrders ?? 0}</div>
            <div className="eh-ws-stat-label">
              <FaBoxOpen className="me-1" /> Orders awaiting delivery
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="eh-card eh-ws-stat">
            <div className="eh-ws-stat-value" style={{ fontSize: "1.1rem", marginTop: 8 }}>
              {subText}
            </div>
            <div className="eh-ws-stat-label">
              <FaCalendarAlt className="me-1" /> Subscription period ends
            </div>
          </div>
        </div>
      </div>

      {isPending ? (
        <Message variant="info">
          We are reviewing your pharmacy. Approving usually happens shortly — once
          approved, your 14-day free trial begins automatically.
        </Message>
      ) : (
        <div className="eh-card eh-card-pad">
          <h2 className="eh-card-title mb-2">Next steps</h2>
          <p className="eh-muted mb-3">
            Keep your inventory up to date and deliver orders promptly to keep customers
            coming back.
          </p>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/workspace/medicines/new" className="btn btn-primary">
              <FaPlus className="me-2" /> Add a medicine
            </Link>
            <Link to="/workspace/orders" className="btn btn-light">
              View orders
            </Link>
          </div>
        </div>
      )}
    </>
  );
};

export default Overview;
