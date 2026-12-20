import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaLock, FaKey, FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import { useResetPasswordMutation } from "../slices/usersApiSlice";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const navigate = useNavigate();
  const { id, token } = useParams();

  const [updatePassword, { isLoading }] = useResetPasswordMutation();

  const submitHandler = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    try {
      await updatePassword({ password, id, token }).unwrap();
      setPassword("");
      setConfirmPassword("");
      toast.success("Password updated successfully. Please sign in.");
      navigate("/login");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to reset password.");
    }
  };

  return (
    <div className="eh-auth">
      <div className="eh-auth-art">
        <div>
          <span className="eh-eyebrow" style={{ background: "rgba(255,255,255,.12)", color: "#99f6e4", borderColor: "rgba(255,255,255,.18)" }}>
            <FaKey /> Account recovery
          </span>
          <h2>Choose a strong new password.</h2>
          <p>
            Use at least 6 characters, mixing letters and numbers for better
            security.
          </p>
        </div>
      </div>

      <div className="eh-auth-panel">
        <div className="eh-auth-card eh-animate-in eh-animate-in">
          <h1>Set a new password</h1>
          <p className="eh-sub">Your new password will be used for all future sign-ins.</p>
          <Form onSubmit={submitHandler}>
            <Form.Group className="mb-3" controlId="password">
              <Form.Label>New password</Form.Label>
              <div className="eh-input-icon">
                <FaLock />
                <Form.Control
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  name="password"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  required
                />
              </div>
            </Form.Group>
            <Form.Group className="mb-4" controlId="confirmPassword">
              <Form.Label>Confirm new password</Form.Label>
              <div className="eh-input-icon">
                <FaLock />
                <Form.Control
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  type="password"
                  name="confirmPassword"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                />
              </div>
            </Form.Group>
            <Button type="submit" variant="primary" size="lg" className="w-100" disabled={isLoading}>
              {isLoading ? "Updating…" : "Change password"}
            </Button>
          </Form>
          <div className="eh-auth-foot">
            <Link to="/login" className="fw-semibold">
              <FaArrowLeft className="me-1" size={11} /> Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
