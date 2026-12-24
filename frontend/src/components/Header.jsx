import { useState } from "react";
import { Navbar, Nav, NavDropdown, Container, Badge } from "react-bootstrap";
import {
  FaCapsules,
  FaUserMd,
  FaTint,
  FaPhoneAlt,
  FaInfoCircle,
  FaShoppingCart,
  FaSignOutAlt,
  FaThLarge,
  FaCalendarCheck,
  FaComments,
  FaHeartbeat,
  FaStore,
} from "react-icons/fa";
import { useSelector, useDispatch } from "react-redux";
import { LinkContainer } from "react-router-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useLogoutMutation } from "../slices/usersApiSlice";
import { logout } from "../slices/authSlice";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("") || "U";

const Header = () => {
  const [expanded, setExpanded] = useState(false);
  const { cartItems } = useSelector((state) => state.cart);
  const { doctorInfo } = useSelector((state) => state.choice);
  const { userInfo } = useSelector((state) => state.auth);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [logoutApiCall] = useLogoutMutation();

  const cartCount = cartItems.reduce((a, c) => a + c.qty, 0);

  const logoutHandler = async () => {
    try {
      await logoutApiCall().unwrap();
    } catch (err) {
      // Even if the request fails, clear local session.
    }
    dispatch(logout());
    setExpanded(false);
    navigate("/login");
  };

  const close = () => setExpanded(false);

  return (
    <header className="eh-navbar">
      <Container>
        <Navbar expanded={expanded} onToggle={setExpanded} expand="lg" className="p-0">
          <Navbar.Brand as={Link} to="/" className="eh-brand" onClick={close}>
            <span className="eh-brand-mark">
              <FaHeartbeat />
            </span>
            eHealth
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="eh-main-nav" className="border-0 shadow-none" />
          <Navbar.Collapse id="eh-main-nav">
            <Nav className="mx-auto align-items-lg-center gap-lg-1">
              <Nav.Item>
                <LinkContainer to="/Medicine">
                  <Nav.Link className="eh-nav-link" onClick={close}>
                    <FaCapsules /> Medicine
                  </Nav.Link>
                </LinkContainer>
              </Nav.Item>
              <Nav.Item>
                <LinkContainer to="/Doctor">
                  <Nav.Link className="eh-nav-link" onClick={close}>
                    <FaUserMd /> Doctors
                  </Nav.Link>
                </LinkContainer>
              </Nav.Item>
              <Nav.Item>
                <LinkContainer to="/Blood">
                  <Nav.Link className="eh-nav-link" onClick={close}>
                    <FaTint /> Blood
                  </Nav.Link>
                </LinkContainer>
              </Nav.Item>
              <Nav.Item>
                <LinkContainer to="/for-pharmacies">
                  <Nav.Link className="eh-nav-link" onClick={close}>
                    <FaStore /> For pharmacies
                  </Nav.Link>
                </LinkContainer>
              </Nav.Item>
              <Nav.Item>
                <LinkContainer to="/Aboutus">
                  <Nav.Link className="eh-nav-link" onClick={close}>
                    <FaInfoCircle /> About
                  </Nav.Link>
                </LinkContainer>
              </Nav.Item>
              <Nav.Item>
                <LinkContainer to="/Contactus">
                  <Nav.Link className="eh-nav-link" onClick={close}>
                    <FaPhoneAlt /> Contact
                  </Nav.Link>
                </LinkContainer>
              </Nav.Item>
            </Nav>

            <div className="eh-nav-actions">
              <Link
                to="/cart"
                className="eh-icon-btn"
                aria-label={`Shopping cart, ${cartCount} items`}
                onClick={close}
              >
                <FaShoppingCart />
                {cartCount > 0 && <span className="eh-count-badge">{cartCount}</span>}
              </Link>

              {!userInfo ? (
                <>
                  <Link to="/login" className="btn btn-light" onClick={close}>
                    Sign in
                  </Link>
                  <Link to="/register" className="btn btn-primary" onClick={close}>
                    Get started
                  </Link>
                </>
              ) : (
                <NavDropdown
                  align="end"
                  className="eh-dropdown"
                  title={
                    <span className="eh-user-btn">
                      <span className="eh-avatar">{initials(userInfo.name)}</span>
                      <span className="d-none d-sm-inline text-truncate" style={{ maxWidth: 120 }}>
                        {userInfo.name?.split(" ")[0]}
                      </span>
                    </span>
                  }
                  id="eh-user-menu"
                >
                  <NavDropdown.Header>
                    {userInfo.isAdmin ? "Admin account" : "My account"}
                  </NavDropdown.Header>
                  {userInfo.memberships?.length > 0 && (
                    <NavDropdown.Item as={Link} to="/workspace" onClick={close}>
                      <FaStore /> My workspace
                    </NavDropdown.Item>
                  )}
                  <NavDropdown.Item
                    as={Link}
                    to={userInfo.isAdmin ? "/admin/profile" : "/myprofile"}
                    onClick={close}
                  >
                    <FaThLarge /> Dashboard
                  </NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/cart" onClick={close}>
                    <FaShoppingCart /> Cart
                    {cartCount > 0 && (
                      <Badge bg="success" pill className="ms-auto">
                        {cartCount}
                      </Badge>
                    )}
                  </NavDropdown.Item>
                  {!userInfo.isAdmin && (
                    <NavDropdown.Item as={Link} to="/placeappointment" onClick={close}>
                      <FaCalendarCheck /> Appointment
                      {doctorInfo.length > 0 && (
                        <Badge bg="warning" text="dark" pill className="ms-auto">
                          pending
                        </Badge>
                      )}
                    </NavDropdown.Item>
                  )}
                  <NavDropdown.Item as={Link} to={userInfo.isAdmin ? "/admin/chat" : "/chat"} onClick={close}>
                    <FaComments /> Messages
                  </NavDropdown.Item>
                  <NavDropdown.Divider />
                  <NavDropdown.Item onClick={logoutHandler} className="text-danger">
                    <FaSignOutAlt /> Sign out
                  </NavDropdown.Item>
                </NavDropdown>
              )}
            </div>
          </Navbar.Collapse>
        </Navbar>
      </Container>
    </header>
  );
};

export default Header;
