import { useRef } from "react";
import { Form, Button } from "react-bootstrap";
import { FaUpload } from "react-icons/fa";
import { toast } from "react-toastify";
import { useUploadImageMutation } from "../../slices/uploadApiSlice";

/**
 * Image field with preview, URL input and file upload.
 * value: image path/url, onChange(path)
 */
const ImageUploadField = ({ value, onChange, controlId = "image" }) => {
  const fileRef = useRef(null);
  const [uploadImage, { isLoading }] = useUploadImageMutation();

  const uploadFileHandler = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      e.target.value = "";
      return;
    }
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await uploadImage(formData).unwrap();
      onChange(res.image);
      toast.success(res.message || "Image uploaded");
    } catch (err) {
      toast.error(err?.data?.message || "Image upload failed");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <Form.Group controlId={controlId}>
      <Form.Label>Image</Form.Label>
      <div className="eh-avatar-upload mb-2">
        {value ? (
          <img
            src={value}
            alt="Preview"
            style={{
              width: 72,
              height: 72,
              borderRadius: 12,
              objectFit: "cover",
              border: "1px solid var(--eh-border)",
            }}
          />
        ) : null}
        <div className="flex-grow-1">
          <Form.Control
            type="text"
            placeholder="Enter image URL or upload a file"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={uploadFileHandler}
        style={{ display: "none" }}
      />
      <Button
        type="button"
        variant="light"
        size="sm"
        disabled={isLoading}
        onClick={() => fileRef.current?.click()}
      >
        <FaUpload className="me-2" /> {isLoading ? "Uploading…" : "Upload image"}
      </Button>
    </Form.Group>
  );
};

export default ImageUploadField;
