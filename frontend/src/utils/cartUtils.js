const round2 = (num) => Math.round(Number(num) * 100) / 100;

export const PROMO_CODES = {
  NewUser: { discount: 100, label: "৳100 off for new users" },
};

export const getPromoDiscount = (promo, itemsPrice) => {
  const code = PROMO_CODES[promo];
  if (!code) return 0;
  return Math.min(code.discount, Number(itemsPrice) || 0);
};

export const getCartOrg = (cartItems = []) => {
  const org = cartItems[0]?.org;
  if (!org) return null;
  return typeof org === "string" ? { _id: org, name: "" } : org;
};

export const updateCart = (state) => {
  state.itemsPrice = round2(
    state.cartItems.reduce((acc, item) => acc + item.price * item.qty, 0)
  );
  state.shippingPrice = state.cartItems.length === 0 ? 0 : state.itemsPrice > 2000 ? 120 : 60;
  const discount = getPromoDiscount(state.promo, state.itemsPrice);
  state.discountPrice = discount;
  state.totalPrice = round2(
    Number(state.itemsPrice) + Number(state.shippingPrice) - discount
  );

  localStorage.setItem("cart", JSON.stringify(state));
  return state;
};
