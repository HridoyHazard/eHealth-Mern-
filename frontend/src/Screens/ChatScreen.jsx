import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FaComments, FaEnvelope, FaArrowLeft } from "react-icons/fa";
import { PrettyChatWindow } from "react-chat-engine-pretty";
import EmptyState from "../components/EmptyState";

const ChatScreen = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const chat = userInfo?.chat;

  if (!chat?.projectId || !chat?.username || !chat?.secret) {
    return (
      <div className="eh-container eh-page">
        <div className="eh-page-head">
          <div>
            <span className="eh-eyebrow">
              <FaComments /> Support
            </span>
            <h1>Messages</h1>
            <p>Chat with our care team about doctors, medicines or orders.</p>
          </div>
        </div>
        <EmptyState
          icon={<FaComments />}
          title="Live chat is not enabled"
          message="Real-time chat has not been configured on this server yet. You can still reach our team by email or phone."
          action={
            <div className="d-flex flex-wrap gap-2 justify-content-center">
              <a href="mailto:support@ehealth.com" className="btn btn-primary">
                <FaEnvelope className="me-2" /> Email support
              </a>
              <Link to={userInfo?.isAdmin ? "/admin/profile" : "/myprofile"} className="btn btn-light">
                <FaArrowLeft className="me-2" /> Back to dashboard
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="eh-container eh-page">
      <div className="eh-page-head">
        <div>
          <span className="eh-eyebrow">
            <FaComments /> Support
          </span>
          <h1>Messages</h1>
          <p>Chat directly with our care team.</p>
        </div>
      </div>
      <div className="eh-card overflow-hidden" style={{ height: "72vh" }}>
        <PrettyChatWindow
          projectId={chat.projectId}
          username={chat.username}
          secret={chat.secret}
          style={{ height: "100%" }}
        />
      </div>
    </div>
  );
};

export default ChatScreen;
