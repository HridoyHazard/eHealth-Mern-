import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Button } from "react-bootstrap";
import {
  FaArrowLeft,
  FaArrowRight,
  FaMinus,
  FaPlus,
  FaShoppingCart,
  FaTag,
  FaTrash,
  FaTruck,
  FaStore,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import EmptyState from "../../components/EmptyState";
import PageHeader from "../../components/PageHeader";
import { addToCart, removeFromCart, savePromo } from "../../slices/cartSlice";
import { PROMO_CODES, getPromoDiscount, getCartOrg } from "../../utils/cartUtils";
import { formatTaka } from "../../utils/format";

const CartScreen = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cart = useSelector((state) => state.cart);
  const { cartItems, promo } = cart;
  const { userInfo } = useSelector((state) => state.auth);
  const [promoInput, setPromoInput] = useState(promo || "");
  const [promoError, setPromoError] = useState("");

  const itemsPrice = Number(cart.itemsPrice) || 0;
  const shippingPrice = Number(cart.shippingPrice) || 0;
  const discount = getPromoDiscount(promo, itemsPrice);
  const totalPrice = Math.max(0, itemsPrice + shippingPrice - discount);
  const totalQty = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const cartOrg = getCartOrg(cartItems);

  const updateQty = (item, qty) => dispatch(addToCart({ ...item, qty }));

  const applyPromo = () => {
    const code = promoInput.trim();
    if (!code) {
      dispatch(savePromo(""));
      setPromoError("");
      return;
    }
    if (PROMO_CODES[code]) {
      dispatch(savePromo(code));
      setPromoError("");
      toast.success(`Promo applied: ${PROMO_CODES[code].label}`);
    } else {
      setPromoError("That promo code is not valid.");
    }
  };

  const checkoutHandler = () => {
    if (promoInput.trim() !== (promo || "")) dispatch(savePromo(promoInput.trim()));
    navigate(userInfo ? "/shipping" : "/login?redirect=/shipping");
  };

  return (
    <div className="eh-container eh-page">
      <PageHeader
        eyebrow="Your cart"
        title="Shopping cart"
        subtitle={totalQty > 0 ? `${totalQty} item${totalQty === 1 ? "" : "s"} ready for checkout.` : undefined}
      />

      {cartItems.length === 0 ? (
        <EmptyState
          icon={<FaShoppingCart />}
          title="Your cart is empty"
          message="Browse our pharmacy and add medicines you need — they'll show up here."
          action={
            <Link to="/Medicine" className="btn btn-primary">
              Browse medicines <FaArrowRight className="ms-2" size={12} />
            </Link>
          }
        />
      ) : (
        <div className="eh-detail-layout">
          <div className="eh-card eh-card-pad">
            {cartOrg?.name && (
              <p className="eh-muted eh-text-sm mb-3">
                <FaStore className="me-2" style={{ color: "var(--eh-primary)" }} />
                Fulfilled by <strong style={{ color: "var(--eh-ink)" }}>{cartOrg.name}</strong>
              </p>
            )}
            {cartItems.map((item) => (
              <div key={item._id} className="eh-line-item">
                <img src={item.image} alt={item.name} />
                <div className="min-w-0">
                  <Link to={`/med/${item._id}`} className="eh-li-name d-block text-truncate">
                    {item.name}
                  </Link>
                  <span className="eh-li-sub">{formatTaka(item.price)} each</span>
                </div>
                <div className="eh-qty ms-auto" role="group" aria-label={`Quantity for ${item.name}`}>
                  <button
                    type="button"
                    onClick={() => updateQty(item, item.qty - 1)}
                    disabled={item.qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    <FaMinus size={10} />
                  </button>
                  <span>{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(item, item.qty + 1)}
                    disabled={item.qty >= item.countInStock}
                    aria-label="Increase quantity"
                  >
                    <FaPlus size={10} />
                  </button>
                </div>
                <span className="eh-li-price">{formatTaka(item.price * item.qty)}</span>
                <button
                  type="button"
                  className="btn btn-link text-danger p-1"
                  onClick={() => dispatch(removeFromCart(item._id))}
                  aria-label={`Remove ${item.name}`}
                >
                  <FaTrash />
                </button>
              </div>
            ))}

            <div className="mt-3">
              <Link to="/Medicine" className="btn btn-light btn-sm">
                <FaArrowLeft className="me-2" /> Continue shopping
              </Link>
            </div>
          </div>

          <div className="d-flex flex-column gap-3">
            <div className="eh-card eh-card-pad">
              <h2 className="eh-card-title mb-3">Order summary</h2>
              <div className="eh-detail-row">
                <span className="label">Items ({totalQty})</span>
                <span className="value">{formatTaka(itemsPrice)}</span>
              </div>
              <div className="eh-detail-row">
                <span className="label">
                  <FaTruck className="me-1" /> Shipping
                </span>
                <span className="value">{formatTaka(shippingPrice)}</span>
              </div>
              {discount > 0 && (
                <div className="eh-detail-row">
                  <span className="label">
                    <FaTag className="me-1" /> Promo ({promo})
                  </span>
                  <span className="value" style={{ color: "var(--eh-success)" }}>
                    −{formatTaka(discount)}
                  </span>
                </div>
              )}
              <div className="eh-detail-row total">
                <span className="label">Total</span>
                <span className="value">{formatTaka(totalPrice)}</span>
              </div>
              <p className="eh-muted eh-text-xs mt-2 mb-0">
                Free shipping threshold: orders above {formatTaka(2000)} get
                discounted delivery ({formatTaka(120)} instead of {formatTaka(60)}).
              </p>
            </div>

            <div className="eh-card eh-card-pad">
              <h2 className="eh-card-title mb-3">
                <FaTag style={{ color: "var(--eh-primary)" }} /> Promo code
              </h2>
              <Form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyPromo();
                }}
                className="d-flex gap-2"
              >
                <Form.Control
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    setPromoError("");
                  }}
                  placeholder="Enter promo code"
                  aria-label="Promo code"
                />
                <Button type="submit" variant="light">
                  Apply
                </Button>
              </Form>
              {promoError && <p className="text-danger eh-text-sm mt-2 mb-0">{promoError}</p>}
              {promo && !promoError && (
                <p className="eh-text-sm mt-2 mb-0" style={{ color: "var(--eh-success)" }}>
                  <FaTag className="me-1" /> {PROMO_CODES[promo]?.label || promo} applied
                </p>
              )}
            </div>

            <Button variant="primary" size="lg" onClick={checkoutHandler} className="w-100">
              Proceed to checkout <FaArrowRight className="ms-2" size={12} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartScreen;
