import Steps from "./Steps";

// steps: 1 = date & time, 2 = patient info, 3 = confirm
const AppointmentSteps = ({ steps = 0 }) => {
  return (
    <Steps
      current={steps}
      steps={[
        { label: "Doctor", to: "/Doctor" },
        { label: "Date & time", to: "/appointmentdate" },
        { label: "Patient info", to: "/appointmentaddress" },
        { label: "Confirm", to: "/placeappointment" },
      ]}
    />
  );
};

export default AppointmentSteps;
