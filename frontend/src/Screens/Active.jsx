import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { FaCheckCircle, FaTimesCircle, FaSpinner } from "react-icons/fa";
import { useActiveUserMutation } from "../slices/usersApiSlice";

const Active = () => {
  const { token } = useParams();
  const [activeUser, { isLoading, isSuccess, isError, error }] = useActiveUserMutation();
  const started = useRef(false);

  useEffect(() => {
    if (token && !started.current) {
      started.current = true;
      activeUser(token);
    }
  }, [activeUser, token]);

  return (
    <div className="eh-container eh-page">
      <div className="eh-card eh-card-pad text-center mx-auto" style={{ maxWidth: 520, marginTop: "3rem" }}>
        {isLoading || (!isSuccess && !isError) ? (
          <>
            <div className="eh-loader">
              <FaSpinner className="eh-spin-icon" size={34} style={{ color: "var(--eh-primary)" }} />
            </div>
            <h2>Verifying your account…</h2>
            <p className="eh-muted">This will only take a moment.</p>
          </>
        ) : isSuccess ? (
          <>
            <div className="eh-empty-icon" style={{ background: "var(--eh-success-soft)", color: "var(--eh-success)" }}>
              <FaCheckCircle />
            </div>
            <h2>Your account is verified</h2>
            <p className="eh-muted">You can now sign in and start using eHealth.</p>
            <Link to="/login" className="btn btn-primary">
              Continue to sign in
            </Link>
          </>
        ) : (
          <>
            <div className="eh-empty-icon" style={{ background: "var(--eh-danger-soft)", color: "var(--eh-danger)" }}>
              <FaTimesCircle />
            </div>
            <h2>Verification failed</h2>
            <p className="eh-muted">
              {error?.data?.message || "This activation link is invalid or has expired."}
            </p>
            <Link to="/login" className="btn btn-primary">
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default Active;
