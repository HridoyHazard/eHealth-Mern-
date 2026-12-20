import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import { FaArrowLeft } from "react-icons/fa";
import { toast } from "react-toastify";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import {
  useGetUserDetailsQuery,
  useUpdateUserMutation,
} from "../../slices/usersApiSlice";

const UserEditScreen = () => {
  const { id: userId } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const { data: user, isLoading, error } = useGetUserDetailsQuery(userId);
  const [updateUser, { isLoading: loadingUpdate }] = useUpdateUserMutation();

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setIsAdmin(Boolean(user.isAdmin));
    }
  }, [user]);

  const submitHandler = async (e) => {
    e.preventDefault();
    try {
      await updateUser({ userId, name, email, isAdmin }).unwrap();
      toast.success("User updated successfully");
      navigate("/admin/userlist");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to update user");
    }
  };

  return (
    <div className="eh-container eh-page">
      <Link to="/admin/userlist" className="btn btn-light btn-sm mb-4">
        <FaArrowLeft className="me-2" /> Back to users
      </Link>
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="eh-card eh-card-pad eh-animate-in">
            <h1 style={{ fontSize: "1.6rem" }}>Edit user</h1>
            <p className="eh-muted mb-4">Update account details and permissions.</p>

            {isLoading ? (
              <Loader text="Loading user…" />
            ) : error ? (
              <Message variant="danger">{error?.data?.message || "User not found."}</Message>
            ) : (
              <Form onSubmit={submitHandler}>
                <Form.Group className="mb-3" controlId="name">
                  <Form.Label>Full name</Form.Label>
                  <Form.Control type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                </Form.Group>
                <Form.Group className="mb-3" controlId="email">
                  <Form.Label>Email address</Form.Label>
                  <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </Form.Group>
                <Form.Group className="mb-4" controlId="isAdmin">
                  <Form.Check
                    type="checkbox"
                    label="Grant administrator access"
                    checked={isAdmin}
                    onChange={(e) => setIsAdmin(e.target.checked)}
                  />
                </Form.Group>
                <div className="d-flex justify-content-end gap-2">
                  <Button type="button" variant="light" onClick={() => navigate("/admin/userlist")}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={loadingUpdate}>
                    {loadingUpdate ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </Form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserEditScreen;
