import Steps from "./Steps";

// value: 0 = login, 1 = shipping, 2 = payment, 3 = place order
const CheckOutSteps = ({ value = 0 }) => {
  return (
    <Steps
      current={value}
      steps={[
        { label: "Cart", to: "/cart" },
        { label: "Shipping", to: "/shipping" },
        { label: "Payment", to: "/payment" },
        { label: "Review", to: "/placeorder" },
      ]}
    />
  );
};

export default CheckOutSteps;
