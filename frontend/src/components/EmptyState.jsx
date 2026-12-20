import { FaInbox } from "react-icons/fa";

const EmptyState = ({ icon, title = "Nothing here yet", message, action }) => {
  return (
    <div className="eh-empty">
      <div className="eh-empty-icon">{icon || <FaInbox />}</div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
};

export default EmptyState;
