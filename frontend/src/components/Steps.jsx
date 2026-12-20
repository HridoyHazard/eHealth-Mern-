import { Link } from "react-router-dom";

/**
 * Lightweight, accessible stepper.
 * steps: [{ label, to }], current: zero-based index of the active step
 */
const Steps = ({ steps, current = 0 }) => {
  return (
    <ol className="eh-steps" aria-label="Progress">
      {steps.map((step, index) => {
        const state =
          index < current ? "done" : index === current ? "current" : "todo";
        const content = (
          <>
            <span className="eh-step-num">{index + 1}</span>
            <span>{step.label}</span>
          </>
        );
        return (
          <li key={step.label} className="d-inline-flex align-items-center gap-1" style={{ listStyle: "none" }}>
            {step.to ? (
              <Link to={step.to} className={`eh-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
                {content}
              </Link>
            ) : (
              <span className={`eh-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
                {content}
              </span>
            )}
            {index < steps.length - 1 && (
              <span className={`eh-step-line ${index < current ? "done" : ""}`} aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
};

export default Steps;
