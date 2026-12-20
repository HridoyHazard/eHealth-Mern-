import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimesCircle,
} from "react-icons/fa";

const ICONS = {
  success: <FaCheckCircle />,
  danger: <FaTimesCircle />,
  warning: <FaExclamationTriangle />,
  info: <FaInfoCircle />,
};

const Message = ({ variant = "info", children, className = "" }) => {
  const key = ICONS[variant] ? variant : "info";
  return (
    <div className={`eh-alert eh-alert-${key} ${className}`} role="alert">
      {ICONS[key]}
      <div>{children}</div>
    </div>
  );
};

export default Message;
