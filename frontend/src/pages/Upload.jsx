import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import "./css/upload.css";

export default function Upload() {
  const [isUploading, setIsUploading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);

  const [formData, setFormData] = useState({
    type: "",
    color: "",
    occasion: "",
    image: null,
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isUploading) return; // prevent double click

    const { type, color, occasion, image } = formData;

    if (!type || !color || !occasion || !image) {
      setError("Please complete all fields including image.");
      return;
    }

    try {
      setIsUploading(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      const formDataToSend = new FormData();
      formDataToSend.append("type", type);
      formDataToSend.append("color", color);
      formDataToSend.append("occasion", occasion);
      formDataToSend.append("image", image);

      const response = await fetch("http://localhost:5000/api/wardrobe", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formDataToSend,
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess("Item added successfully ✓");

        setPreview(null);
        setFormData({
          type: "",
          color: "",
          occasion: "",
          image: null,
        });

        const fileInput = document.getElementById("image-upload");
        if (fileInput) fileInput.value = "";
      } else {
        setError(data.message || "Upload failed");
      }

    } catch (error) {
      setError("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess("");
      }, 3000); 

      return () => clearTimeout(timer);
    }
  }, [success]);


  const COLOR_STYLES = {
    Black: "#000000",
    White: "#ffffff",
    Grey: "#808080",
    Beige: "#f5f5dc",
    Brown: "#8b4513",

    Red: "#ff0000",
    Maroon: "#800000",
    Blue: "#0000ff",
    Navy: "#000080",

    Green: "#008000",
    Olive: "#808000",

    Yellow: "#ffff00",
    Orange: "#ffa500",
    Purple: "#800080",
    Pink: "#ffc0cb",

    Silver: "#c0c0c0",
    Gold: "#d4af37"
  };


  return (
    <Layout>
      <div className="upload-container">
        <h1 className="upload-title">Add to Your Wardrobe</h1>

        {error && <p className="upload-error">{error}</p>}
        {success && <p className="upload-success">{success}</p>}

        <div className="upload-content">

          <div className="image-upload">
            <label className="image-placeholder">
              {preview ? (
                <div className="preview-wrapper">
                  <img src={preview} alt="preview" className="preview-image" />
                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      setPreview(null);
                      setFormData({ ...formData, image: null });
                    }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                "Click to Upload Image"
              )}

              <input
                type="file"
                id="image-upload"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    setPreview(URL.createObjectURL(file));
                    setFormData({ ...formData, image: file });
                  }
                }}
              />
            </label>
          </div>

          <form className="upload-form" onSubmit={handleSubmit}>
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
            >
              <option value="">Select Type</option>
              <option>Top</option>
              <option>Bottom</option>
              <option>Shoes</option>
              <option>Accessory</option>
            </select>

            <div className="color-options">
              {["Black", "White", "Grey", "Beige", "Brown", "Red", "Maroon", "Blue", "Navy", "Green", "Olive", "Yellow", "Orange", "Purple", "Pink", "Silver", "Gold"].map((clr) => (
                <button
                  type="button"
                  key={clr}
                  className={`color-circle ${formData.color === clr ? "active" : ""}`}
                  style={{ backgroundColor: COLOR_STYLES[clr] }}
                  onClick={() =>
                    setFormData({ ...formData, color: clr })
                  }
                />
              ))}
            </div>

            <select
              name="occasion"
              value={formData.occasion}
              onChange={handleChange}
              required
            >
              <option value="">Select Occasion</option>
              <option>Casual</option>
              <option>Formal</option>
              <option>Party</option>
              <option>Office</option>
            </select>

            <button type="submit" disabled={isUploading}>
              {isUploading ? "Uploading..." : "Add Item"}
            </button>
          </form>

        </div>
      </div>
    </Layout>
  );
}