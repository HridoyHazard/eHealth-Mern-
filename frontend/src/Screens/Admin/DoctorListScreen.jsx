import { Link, useNavigate } from "react-router-dom";
import { Table, Button } from "react-bootstrap";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import { TableSkeleton } from "../../components/Loader";
import EmptyState from "../../components/EmptyState";
import {
  useGetDoctorsQuery,
  useCreateDoctorMutation,
  useDeleteDoctorMutation,
} from "../../slices/doctorsApiSlice";

const DoctorListScreen = () => {
  const navigate = useNavigate();
  const { data: doctors = [], isLoading, error } = useGetDoctorsQuery();
  const [createDoctor, { isLoading: loadingCreate }] = useCreateDoctorMutation();
  const [deleteDoctor] = useDeleteDoctorMutation();

  const createHandler = async () => {
    try {
      const doctor = await createDoctor().unwrap();
      navigate(`/admin/doctor/${doctor._id}/create`);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to create doctor");
    }
  };

  const deleteHandler = async (id) => {
    const result = await Swal.fire({
      title: "Delete this doctor?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete it",
    });
    if (!result.isConfirmed) return;
    try {
      await deleteDoctor(id).unwrap();
      toast.success("Doctor deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to delete doctor");
    }
  };

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Doctors"
        subtitle="Manage the doctor directory, schedules and chamber details."
        actions={
          <Button variant="primary" onClick={createHandler} disabled={loadingCreate}>
            <FaPlus className="me-2" /> {loadingCreate ? "Creating…" : "Add doctor"}
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load doctors."}</Message>
      ) : doctors.length === 0 ? (
        <EmptyState title="No doctors yet" message="Add the first doctor to the directory." />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialty</th>
                <th>Chamber</th>
                <th>Schedule</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doctor) => (
                <tr key={doctor._id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={doctor.image}
                        alt=""
                        style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", background: "#f1f5f9" }}
                      />
                      <Link to={`/doctor/${doctor._id}`} className="fw-semibold">
                        {doctor.name}
                      </Link>
                    </div>
                  </td>
                  <td>{doctor.specialist}</td>
                  <td>{doctor.chamber}</td>
                  <td>{doctor.available}</td>
                  <td className="text-end">
                    <span className="eh-actions">
                      <Link to={`/admin/doctor/${doctor._id}/edit`} className="btn btn-light btn-sm" aria-label={`Edit ${doctor.name}`}>
                        <FaEdit />
                      </Link>
                      <Button variant="danger" size="sm" onClick={() => deleteHandler(doctor._id)} aria-label={`Delete ${doctor.name}`}>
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

export default DoctorListScreen;
