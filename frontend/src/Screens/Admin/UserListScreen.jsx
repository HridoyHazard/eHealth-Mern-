import { Link } from "react-router-dom";
import { Table, Button } from "react-bootstrap";
import { FaCheck, FaEdit, FaTimes, FaTrash } from "react-icons/fa";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import { TableSkeleton } from "../../components/Loader";
import EmptyState from "../../components/EmptyState";
import { useGetUsersQuery, useDeleteUserMutation } from "../../slices/usersApiSlice";
import { formatDate } from "../../utils/format";

const UserListScreen = () => {
  const { data: users = [], isLoading, error } = useGetUsersQuery();
  const [deleteUser] = useDeleteUserMutation();

  const deleteHandler = async (user) => {
    const result = await Swal.fire({
      title: `Delete ${user.name}?`,
      text: "This user account will be permanently removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete user",
    });
    if (!result.isConfirmed) return;
    try {
      await deleteUser(user._id).unwrap();
      toast.success("User deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to delete user");
    }
  };

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Users"
        subtitle="View registered accounts, promote admins or remove users."
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load users."}</Message>
      ) : users.length === 0 ? (
        <EmptyState title="No users yet" message="Registered users will appear here." />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Verified</th>
                <th>Role</th>
                <th>Joined</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <span className="eh-avatar">{user.name?.[0]?.toUpperCase()}</span>
                      <span className="fw-semibold">{user.name}</span>
                    </div>
                  </td>
                  <td>
                    <a href={`mailto:${user.email}`}>{user.email}</a>
                  </td>
                  <td>
                    {user.isVerified ? (
                      <FaCheck style={{ color: "var(--eh-success)" }} aria-label="Verified" />
                    ) : (
                      <FaTimes style={{ color: "var(--eh-danger)" }} aria-label="Not verified" />
                    )}
                  </td>
                  <td>
                    <span className={`eh-badge ${user.isAdmin ? "eh-badge-primary" : "eh-badge-muted"}`}>
                      {user.isAdmin ? "Admin" : "Customer"}
                    </span>
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td className="text-end">
                    <span className="eh-actions">
                      <Link to={`/admin/user/${user._id}/edit`} className="btn btn-light btn-sm" aria-label={`Edit ${user.name}`}>
                        <FaEdit />
                      </Link>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={user.isAdmin}
                        onClick={() => deleteHandler(user)}
                        aria-label={`Delete ${user.name}`}
                      >
                        <FaTrash />
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default UserListScreen;
