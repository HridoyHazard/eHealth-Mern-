import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaHeartbeat,
  FaCheckCircle,
  FaSignInAlt,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { useLoginMutation } from "../slices/usersApiSlice";
import { setCredentials } from "../slices/authSlice";
import heroImage from "../images/undraw_doctor_kw5l.svg";

const LoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [login, { isLoading }] = useLoginMutation();
  const { userInfo } = useSelector((state) => state.auth);

  const { search } = useLocation();
  const sp = new URLSearchParams(search);
  const redirect = sp.get("redirect") || "/";

  useEffect(() => {
    if (userInfo) {
      navigate(redirect === "/" && userInfo.isAdmin ? "/admin/profile" : redirect);
    }
  }, [navigate, redirect, userInfo]);

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      const res = await login({ email, password }).unwrap();
      dispatch(setCredentials({ ...res }));
      toast.success(`Welcome back, ${res.name.split(" ")[0]}!`);
      navigate(redirect === "/" && res.isAdmin ? "/admin/profile" : redirect);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to sign in. Please try again.");
    }
  };

  return (
    <div className="eh-auth">
      <div className="eh-auth-art">
        <div>
          <span className="eh-eyebrow" style={{ background: "rgba(255,255,255,.12)", color: "#99f6e4", borderColor: "rgba(255,255,255,.18)" }}>
            <FaHeartbeat /> eHealth
          </span>
          <h2>Welcome back to better healthcare.</h2>
          <p>
            Sign in to manage your orders, appointments and blood requests —
            all from one secure dashboard.
          </p>
          <div className="eh-auth-points">
            <div className="eh-auth-point">
              <FaCheckCircle /> Track your medicine orders in real time
            </div>
            <div className="eh-auth-point">
              <FaCheckCircle /> Book and manage doctor appointments
            </div>
            <div className="eh-auth-point">
              <FaCheckCircle /> Request emergency blood in seconds
            </div>
          </div>
        </div>
        <img src={heroImage} alt="" />
      </div>

      <div className="eh-auth-panel">
        <div className="eh-auth-card eh-animate-in">
          <div className="eh-auth-hero-mini">
            <span className="eh-brand-mark mx-auto mb-2">
              <FaHeartbeat />
            </span>
          </div>
          <h1>Sign in</h1>
          <p className="eh-sub">Use the email and password you registered with.</p>

          <Form onSubmit={submitHandler} noValidate>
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
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  style={{ paddingRight: "2.75rem" }}
                />
                <button
                  type="button"
                  className="btn btn-link p-0 position-absolute"
                  style={{ right: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--eh-muted)" }}
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </Form.Group>

            <div className="d-flex justify-content-end mb-4">
              <Link
                to={redirect && redirect !== "/" ? `/forgetpassword?redirect=${encodeURIComponent(redirect)}` : "/forgetpassword"}
                className="eh-text-sm fw-semibold"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-100" disabled={isLoading}>
              {isLoading ? (
                "Signing in…"
              ) : (
                <>
                  <FaSignInAlt className="me-2" /> Sign in
                </>
              )}
            </Button>
          </Form>

          <div className="eh-auth-foot">
            New to eHealth?{" "}
            <Link
              className="fw-semibold"
              to={redirect && redirect !== "/" ? `/register?redirect=${encodeURIComponent(redirect)}` : "/register"}
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
