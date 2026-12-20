import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { useSelector } from "react-redux";
import { FaUser, FaEnvelope, FaLock, FaHeartbeat, FaCheckCircle, FaUserPlus } from "react-icons/fa";
import { toast } from "react-toastify";
import { useRegisterMutation } from "../slices/usersApiSlice";
import heroImage from "../images/undraw_doctor_kw5l.svg";

const strengthOf = (password) => {
  if (!password) return null;
  if (password.length < 6) return { label: "Too weak", color: "var(--eh-danger)", width: "25%" };
  if (password.length < 8) return { label: "Fair", color: "var(--eh-warning)", width: "55%" };
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) {
    return { label: "Strong", color: "var(--eh-success)", width: "100%" };
  }
  return { label: "Good", color: "var(--eh-primary)", width: "75%" };
};

const RegisterScreen = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const navigate = useNavigate();
  const [register, { isLoading }] = useRegisterMutation();
  const { userInfo } = useSelector((state) => state.auth);
  const { search } = useLocation();
  const sp = new URLSearchParams(search);
  const redirect = sp.get("redirect") || "/";

  useEffect(() => {
    if (userInfo) navigate(redirect);
  }, [navigate, redirect, userInfo]);

  const strength = strengthOf(password);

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
      const res = await register({ name, email, password }).unwrap();
      setSubmitted(res);
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      toast.success(res.message || "Account created successfully");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to create account. Please try again.");
    }
  };

  return (
    <div className="eh-auth">
      <div className="eh-auth-art">
        <div>
          <span className="eh-eyebrow" style={{ background: "rgba(255,255,255,.12)", color: "#99f6e4", borderColor: "rgba(255,255,255,.18)" }}>
            <FaHeartbeat /> Join eHealth
          </span>
          <h2>Healthcare that fits your life.</h2>
          <p>
            Create a free account to order medicines, book doctor visits and
            help patients find blood donors in emergencies.
          </p>
          <div className="eh-auth-points">
            <div className="eh-auth-point">
              <FaCheckCircle /> Free to join — no hidden charges
            </div>
            <div className="eh-auth-point">
              <FaCheckCircle /> Secure payments with PayPal &amp; AamarPay
            </div>
            <div className="eh-auth-point">
              <FaCheckCircle /> Order history and appointment tracking
            </div>
          </div>
        </div>
        <img src={heroImage} alt="" />
      </div>

      <div className="eh-auth-panel">
        <div className="eh-auth-card eh-animate-in">
          {submitted ? (
            <div className="eh-card eh-card-pad text-center">
              <div className="eh-empty-icon">
                <FaCheckCircle />
              </div>
              <h2 className="mb-2">Account created</h2>
              <p className="eh-muted">
                {submitted.needsVerification
                  ? "We've sent a verification link to your email. Activate your account, then sign in."
                  : "Your account is ready. Sign in to start using eHealth."}
              </p>
              <Link to={`/login?redirect=${encodeURIComponent(redirect)}`} className="btn btn-primary">
                Go to sign in
              </Link>
            </div>
          ) : (
            <>
              <h1>Create your account</h1>
              <p className="eh-sub">It only takes a minute.</p>

              <Form onSubmit={submitHandler} noValidate>
                <Form.Group className="mb-3" controlId="name">
                  <Form.Label>Full name</Form.Label>
                  <div className="eh-input-icon">
                    <FaUser />
                    <Form.Control
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      type="text"
                      name="name"
                      placeholder="Your full name"
                      autoComplete="name"
                      required
                    />
                  </div>
                </Form.Group>

                <Form.Group className="mb-3" controlId="email">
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

                <Form.Group className="mb-2" controlId="password">
                  <Form.Label>Password</Form.Label>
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
                  {strength && (
                    <div className="mt-2">
                      <div style={{ height: 5, background: "#e2e8f0", borderRadius: 999 }}>
                        <div
                          style={{
                            height: "100%",
                            width: strength.width,
                            background: strength.color,
                            borderRadius: 999,
                            transition: "width .2s ease",
                          }}
                        />
                      </div>
                      <small className="eh-muted">
                        Password strength: <strong style={{ color: strength.color }}>{strength.label}</strong>
                      </small>
                    </div>
                  )}
                </Form.Group>

                <Form.Group className="mb-3" controlId="confirmPassword">
                  <Form.Label>Confirm password</Form.Label>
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

                <Form.Group className="mb-4" controlId="terms">
                  <Form.Check
                    type="checkbox"
                    required
                    label={
                      <span className="eh-text-sm">
                        I agree to the{" "}
                        <Link to="/Aboutus" onClick={(e) => e.preventDefault()}>
                          Terms of Use
                        </Link>{" "}
                        &amp;{" "}
                        <Link to="/Aboutus" onClick={(e) => e.preventDefault()}>
                          Privacy Policy
                        </Link>
                      </span>
                    }
                  />
                </Form.Group>

                <Button type="submit" variant="primary" size="lg" className="w-100" disabled={isLoading}>
                  {isLoading ? (
                    "Creating account…"
                  ) : (
                    <>
                      <FaUserPlus className="me-2" /> Create account
                    </>
                  )}
                </Button>
              </Form>

              <div className="eh-auth-foot">
                Already have an account?{" "}
                <Link
                  className="fw-semibold"
                  to={redirect && redirect !== "/" ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}
                >
                  Sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterScreen;
