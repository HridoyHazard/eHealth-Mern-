import { useState } from "react";
import { Link } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaEnvelope, FaKey, FaArrowLeft, FaCheckCircle } from "react-icons/fa";
import { toast } from "react-toastify";
import { useForgetPasswordMutation } from "../slices/usersApiSlice";

const ForgetPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [resetEmail, { isLoading }] = useForgetPasswordMutation();

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await resetEmail({ email }).unwrap();
      setSent(true);
      toast.success("If that email is registered, a reset link is on its way.");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to send reset email.");
    }
  };

  return (
    <div className="eh-auth">
      <div className="eh-auth-art">
        <div>
          <span className="eh-eyebrow" style={{ background: "rgba(255,255,255,.12)", color: "#99f6e4", borderColor: "rgba(255,255,255,.18)" }}>
            <FaKey /> Account recovery
          </span>
          <h2>Forgot your password? No problem.</h2>
          <p>
            Enter the email address linked to your eHealth account and we'll
            send you a secure link to choose a new password.
          </p>
        </div>
      </div>

      <div className="eh-auth-panel">
        <div className="eh-auth-card eh-animate-in">
          {sent ? (
            <div className="eh-card eh-card-pad text-center">
              <div className="eh-empty-icon">
                <FaCheckCircle />
              </div>
              <h2 className="mb-2">Check your inbox</h2>
              <p className="eh-muted">
                If <strong>{email}</strong> is registered, you'll receive a
                password reset link shortly. The link is valid for 1 hour.
              </p>
              <Link to="/login" className="btn btn-primary">
                <FaArrowLeft className="me-2" /> Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h1>Reset your password</h1>
              <p className="eh-sub">
                We'll email you a secure link to reset it.
              </p>
              <Form onSubmit={submitHandler}>
                <Form.Group className="mb-4" controlId="email">
                  <Form.Label>Email address</Form.Label>
                  <div className="eh-input-icon">
                    <FaEnvelope />
                    <Form.Control
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                    />
                  </div>
                </Form.Group>
                <Button type="submit" variant="primary" size="lg" className="w-100" disabled={isLoading}>
                  {isLoading ? "Sending…" : "Send reset link"}
                </Button>
              </Form>
              <div className="eh-auth-foot">
                <Link to="/login" className="fw-semibold">
                  <FaArrowLeft className="me-1" size={11} /> Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgetPassword;
