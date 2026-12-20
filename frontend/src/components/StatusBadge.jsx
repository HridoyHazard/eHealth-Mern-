import { FaCheckCircle, FaClock } from "react-icons/fa";

const StatusBadge = ({ ok, okText = "Yes", pendingText = "Pending" }) => (
  <span className={`eh-badge ${ok ? "eh-badge-success" : "eh-badge-warning"}`}>
    {ok ? <FaCheckCircle /> : <FaClock />}
    {ok ? okText : pendingText}
  </span>
);

export default StatusBadge;
