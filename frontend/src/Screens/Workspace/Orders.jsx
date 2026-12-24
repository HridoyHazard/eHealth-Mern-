import { useState } from "react";
import { Button } from "react-bootstrap";
import { FaBoxOpen, FaTruck } from "react-icons/fa";
import { toast } from "react-toastify";
import PageHeader from "../../components/PageHeader";
import Message from "../../components/Message";
import EmptyState from "../../components/EmptyState";
import { TableSkeleton } from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";
import { formatDate, formatDateTime, formatTaka, shortId } from "../../utils/format";
import {
  useGetWorkspaceOrdersQuery,
  useDeliverWorkspaceOrderMutation,
} from "../../slices/workspaceApiSlice";

const Orders = () => {
  const { data: orders = [], isLoading, error } = useGetWorkspaceOrdersQuery();
  const [deliverOrder, { isLoading: delivering }] = useDeliverWorkspaceOrderMutation();
  const [selectedId, setSelectedId] = useState(null);
  const [actionError, setActionError] = useState("");

  const selected = orders.find((o) => o._id === selectedId);

  const deliverHandler = async (orderId) => {
    setActionError("");
    try {
      await deliverOrder(orderId).unwrap();
      toast.success("Order marked as delivered");
    } catch (err) {
      setActionError(err?.data?.message || "Unable to update order");
      toast.error(err?.data?.message || "Unable to update order");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Orders"
        subtitle="Orders placed by patients for your pharmacy's medicines."
      />
      {actionError && <Message variant="danger">{actionError}</Message>}

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Message variant="danger">
          {error?.data?.message || "Unable to load orders."}
        </Message>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<FaBoxOpen />}
          title="No orders yet"
          message="Orders from patients will appear here as soon as they are placed."
        />
      ) : (
        <>
          <div className="eh-table-wrap eh-table-responsive mb-4">
            <table className="eh-ws-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Delivery</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <span className="eh-id">{shortId(order._id)}</span>
                    </td>
                    <td>
                      <div>{order.user?.name || "—"}</div>
                      <div className="eh-text-xs eh-muted">{order.user?.email}</div>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td className="fw-semibold">{formatTaka(order.totalPrice)}</td>
                    <td>
                      <StatusBadge ok={order.isPaid} okText="Paid" pendingText="Unpaid" />
                    </td>
                    <td>
                      <StatusBadge
                        ok={order.isDelivered}
                        okText="Delivered"
                        pendingText="Pending"
                      />
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex flex-wrap gap-2 justify-content-end">
                        <Button
                          type="button"
                          variant="light"
                          size="sm"
                          onClick={() => setSelectedId(order._id)}
                        >
                          Details
                        </Button>
                        {!order.isDelivered && (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={delivering}
                            onClick={() => deliverHandler(order._id)}
                          >
                            <FaTruck className="me-1" /> Deliver
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selected ? (
            <div className="eh-card eh-card-pad">
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                <h2 className="eh-card-title mb-0">
                  Order {shortId(selected._id)}
                </h2>
                <Button
                  type="button"
                  variant="light"
                  size="sm"
                  onClick={() => setSelectedId(null)}
                >
                  Close
                </Button>
              </div>
              <p className="eh-muted mb-1">
                Placed {formatDateTime(selected.createdAt)} · {selected.paymentMethod}
              </p>
              <div className="mb-3">
                <strong>{selected.shippingAddress?.name}</strong>
                <div className="eh-muted">
                  {selected.shippingAddress?.address}, {selected.shippingAddress?.city}{" "}
                  {selected.shippingAddress?.postalCode}
                </div>
                <div className="eh-muted">Contact: {selected.shippingAddress?.contact}</div>
              </div>
              <ul className="list-unstyled mb-0">
                {selected.orderItems.map((item, idx) => (
                  <li
                    key={`${item.med}-${idx}`}
                    className="d-flex justify-content-between border-bottom py-2"
                  >
                    <span>
                      {item.name} × {item.qty}
                    </span>
                    <span className="fw-semibold">
                      {formatTaka(item.price * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="eh-ws-strip-note">Select "Details" on an order to see its items and shipping address.</p>
          )}
        </>
      )}
    </>
  );
};

export default Orders;
