import { useState } from "react";
import Layout from "../components/Layout";
import "./css/home.css";

export default function Home() {
  const [occasion, setOccasion] = useState("");
  const [weather, setWeather] = useState("");
  const [outfit, setOutfit] = useState(null);

  const handleGenerate = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch("http://localhost:5000/api/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ occasion, weather })
      });

      const data = await response.json();

      if (response.ok) {
        setOutfit(data);
      } else {
        alert(data.message || "Error generating outfit");
      }
    } catch (err) {
      alert("Server error");
    }
  };

  return (
    <Layout>
      <div className="home-container">
        <h1 className="home-title">Curate Your Perfect Look</h1>

        <p className="home-subtitle">
          Intelligent styling powered by your wardrobe.
        </p>

        <div className="controls">
          <select
            value={occasion}
            id="occasion-select"
            onChange={(e) => setOccasion(e.target.value)}
          >
            <option value="">Select Occasion</option>
            <option>Casual</option>
            <option>Formal</option>
            <option>Party</option>
            <option>Office</option>
          </select>

          <select
            value={weather}
            id="weather-select"
            onChange={(e) => setWeather(e.target.value)}
          >
            <option value="">Select Weather</option>
            <option>Hot</option>
            <option>Cold</option>
            <option>Mild</option>
          </select>

          <button onClick={handleGenerate} className="generate-btn">
            Generate Outfit
          </button>
        </div>

        <div className="featured-outfit">
          <h2>Featured Outfit</h2>

          <div className="outfit-card">
            {outfit ? (
              <>
                <div className="outfit-grid">

                  <div className="outfit-item">
                    <img src={outfit.outfit.top.imageUrl} alt="top" />
                    <p>{outfit.outfit.top.color} Top</p>
                  </div>

                  <div className="outfit-item">
                    <img src={outfit.outfit.bottom.imageUrl} alt="bottom" />
                    <p>{outfit.outfit.bottom.color} Bottom</p>
                  </div>

                  <div className="outfit-item">
                    <img src={outfit.outfit.shoes.imageUrl} alt="shoes" />
                    <p>{outfit.outfit.shoes.color} Shoes</p>
                  </div>

                  {outfit.outfit.accessory && (
                    <div className="outfit-item">
                      <img src={outfit.outfit.accessory.imageUrl} alt="accessory" />
                      <p>{outfit.outfit.accessory.color} Accessory</p>
                    </div>
                  )}

                </div>

                <div className="outfit-meta">
                  <p>{outfit.explanation}</p>
                </div>
              </>
            ) : (
              <p>No outfit generated yet.</p>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}