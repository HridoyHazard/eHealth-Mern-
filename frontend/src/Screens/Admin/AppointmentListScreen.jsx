import { Link } from "react-router-dom";
import { Table } from "react-bootstrap";
import { FaCalendarCheck } from "react-icons/fa";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import { TableSkeleton } from "../../components/Loader";
import EmptyState from "../../components/EmptyState";
import StatusBadge from "../../components/StatusBadge";
import { useGetAppointmentsQuery } from "../../slices/appointmentsApiSlice";
import { formatDate, formatDateTime, shortId } from "../../utils/format";

const AppointmentListScreen = () => {
  const { data: appointments = [], isLoading, error } = useGetAppointmentsQuery();

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Admin"
        title="Appointments"
        subtitle="Review and approve doctor appointment requests."
      />

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">{error?.data?.message || "Unable to load appointments."}</Message>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<FaCalendarCheck />}
          title="No appointments yet"
          message="Appointments booked by patients will appear here."
        />
      ) : (
        <div className="eh-table-wrap eh-table-responsive">
          <Table className="eh-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Scheduled</th>
                <th>Booked</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a._id}>
                  <td>
                    <span className="eh-id">{shortId(a._id)}</span>
                  </td>
                  <td>{a.user?.name || a.address?.name || "—"}</td>
                  <td>{a.appointmentItems.map((i) => i.name).join(", ")}</td>
                  <td>{formatDateTime(a.time)}</td>
                  <td>{formatDate(a.createdAt)}</td>
                  <td>
                    <StatusBadge ok={a.isApproved} okText="Approved" pendingText="Pending" />
                  </td>
                  <td className="text-end">
                    <Link to={`/appointment/${a._id}`} className="btn btn-light btn-sm">
                      Details
                    </Link>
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

export default AppointmentListScreen;
