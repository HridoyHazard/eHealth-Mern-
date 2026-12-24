import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "react-bootstrap";
import { FaArrowLeft, FaCheckCircle, FaCreditCard, FaMapMarkerAlt } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Message from "../../components/Message";
import CheckOutSteps from "../../components/CheckOutSteps.jsx";
import { useCreateOrderMutation } from "../../slices/ordersApiSlice";
import { clearCartItems } from "../../slices/cartSlice";
import { getPromoDiscount, getCartOrg } from "../../utils/cartUtils";
import { formatTaka } from "../../utils/format";

const PlaceOrderScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector((state) => state.cart);
  const [createOrder, { isLoading, error }] = useCreateOrderMutation();

  useEffect(() => {
    if (!cart.shippingAddress?.address) navigate("/shipping", { replace: true });
    else if (!cart.paymentMethod) navigate("/payment", { replace: true });
    else if (cart.cartItems.length === 0) navigate("/cart", { replace: true });
  }, [cart.shippingAddress, cart.paymentMethod, cart.cartItems.length, navigate]);

  const itemsPrice = Number(cart.itemsPrice) || 0;
  const shippingPrice = Number(cart.shippingPrice) || 0;
  const discount = getPromoDiscount(cart.promo, itemsPrice);
  const totalPrice = Math.max(0, itemsPrice + shippingPrice - discount);
  const cartOrg = getCartOrg(cart.cartItems);

  const placeOrderHandler = async () => {
    try {
      const res = await createOrder({
        orderItems: cart.cartItems.map((item) => ({ _id: item._id, qty: item.qty })),
        shippingAddress: cart.shippingAddress,
        paymentMethod: cart.paymentMethod,
        promo: cart.promo,
      }).unwrap();
      dispatch(clearCartItems());
      toast.success("Order placed successfully");
      navigate(`/order/${res._id}`);
    } catch (err) {
      toast.error(err?.data?.message || "Unable to place order. Please try again.");
    }
  };

  return (
    <div className="eh-container eh-page">
      <CheckOutSteps value={3} />
      <div className="eh-detail-layout">
        <div className="d-flex flex-column gap-4">
          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaMapMarkerAlt style={{ color: "var(--eh-primary)" }} /> Shipping address
            </h2>
            <p className="mb-1">
              <strong>{cart.shippingAddress.name}</strong>
            </p>
            <p className="mb-1 eh-muted">
              {cart.shippingAddress.address}, {cart.shippingAddress.city} {cart.shippingAddress.postalCode}
            </p>
            <p className="mb-0 eh-muted">Contact: {cart.shippingAddress.contact}</p>
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-3">
              <FaCreditCard style={{ color: "var(--eh-primary)" }} /> Payment method
            </h2>
            <p className="mb-0">
              <strong>{cart.paymentMethod}</strong>
            </p>
          </div>

          <div className="eh-card eh-card-pad">
            <h2 className="eh-card-title mb-2">
              Order items
              {cartOrg?.name ? (
                <span className="eh-muted" style={{ fontSize: "0.85rem", fontWeight: 500 }}>
                  {" "}· {cartOrg.name}
                </span>
              ) : null}
            </h2>
            {cart.cartItems.map((item) => (
              <div key={item._id} className="eh-line-item">
                <img src={item.image} alt={item.name} />
                <div className="min-w-0">
                  <Link to={`/med/${item._id}`} className="eh-li-name d-block text-truncate">
                    {item.name}
                  </Link>
                  <span className="eh-li-sub">
                    {item.qty} × {formatTaka(item.price)}
                  </span>
                </div>
                <span className="eh-li-price">{formatTaka(item.qty * item.price)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="eh-card eh-card-pad">
          <h2 className="eh-card-title mb-3">Order summary</h2>
          <div className="eh-detail-row">
            <span className="label">Items</span>
            <span className="value">{formatTaka(itemsPrice)}</span>
          </div>
          <div className="eh-detail-row">
            <span className="label">Shipping</span>
            <span className="value">{formatTaka(shippingPrice)}</span>
          </div>
          {discount > 0 && (
            <div className="eh-detail-row">
              <span className="label">Promo ({cart.promo})</span>
              <span className="value" style={{ color: "var(--eh-success)" }}>
                −{formatTaka(discount)}
              </span>
            </div>
          )}
          <div className="eh-detail-row total">
            <span className="label">Total</span>
            <span className="value">{formatTaka(totalPrice)}</span>
          </div>

          {error && (
            <div className="mt-3">
              <Message variant="danger">{error?.data?.message || "Unable to place order."}</Message>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-100 mt-3"
            disabled={isLoading || cart.cartItems.length === 0}
            onClick={placeOrderHandler}
          >
            {isLoading ? (
              "Placing order…"
            ) : (
              <>
                <FaCheckCircle className="me-2" /> Place order
              </>
            )}
          </Button>
          <Link to="/cart" className="btn btn-light w-100 mt-2">
            <FaArrowLeft className="me-2" /> Back to cart
          </Link>
          <p className="eh-muted eh-text-xs mt-3 mb-0 text-center">
            By placing this order you agree to our terms and privacy policy.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PlaceOrderScreen;
