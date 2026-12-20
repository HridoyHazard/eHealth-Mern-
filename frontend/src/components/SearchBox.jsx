import { useEffect, useState } from "react";
import { Form } from "react-bootstrap";
import { FaSearch, FaTimes } from "react-icons/fa";

/**
 * Search input.
 * - onChange(keyword): fires on every keystroke (for live filtering)
 * - onSubmit(keyword): fires when the form is submitted or cleared
 */
const SearchBox = ({ initialValue = "", onSubmit, onChange, placeholder = "Search…" }) => {
  const [keyword, setKeyword] = useState(initialValue);

  useEffect(() => {
    setKeyword(initialValue);
  }, [initialValue]);

  const handleChange = (e) => {
    const value = e.target.value;
    setKeyword(value);
    onChange?.(value);
  };

  const submitHandler = (e) => {
    e.preventDefault();
    onSubmit?.(keyword.trim());
  };

  const clear = () => {
    setKeyword("");
    onChange?.("");
    onSubmit?.("");
  };

  return (
    <Form onSubmit={submitHandler} className="eh-input-icon position-relative" role="search">
      <FaSearch />
      <Form.Control
        type="search"
        name="q"
        value={keyword}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={placeholder}
        style={{ paddingRight: keyword ? "2.5rem" : undefined }}
      />
      {keyword && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="btn btn-link p-0 position-absolute"
          style={{ right: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--eh-muted)" }}
        >
          <FaTimes />
        </button>
      )}
    </Form>
  );
};

export default SearchBox;
