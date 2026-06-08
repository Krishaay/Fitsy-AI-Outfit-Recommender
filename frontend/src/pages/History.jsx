import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import "./css/history.css";

export default function History() {
  const [outfits, setOutfits] = useState([]);
  const [occasionFilter, setOccasionFilter] = useState("");
  const [showFavorites, setShowFavorites] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, [occasionFilter, showFavorites]);

  const fetchHistory = async () => {
    console.log("URL:", `http://localhost:5000/api/history?occasion=${occasionFilter}`);
    try {
      const token = localStorage.getItem("token");

      const queryParams = new URLSearchParams();
      if (occasionFilter) queryParams.append("occasion", occasionFilter);
      if (showFavorites) queryParams.append("favorite", "true");

      const response = await fetch(
        `http://localhost:5000/api/history?${queryParams.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok) {
        setOutfits(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteOutfit = async (id) => {
    try {
      const token = localStorage.getItem("token");

      await fetch(`http://localhost:5000/api/history/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setOutfits(outfits.filter(o => o._id !== id));

    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Layout>
      <div className="history-container">
        <h1 className="history-title">Outfit History</h1>


        <div className="history-filters">
          <button
            className="fav-filter-btn"
            onClick={() => setShowFavorites(!showFavorites)}
          >
            {showFavorites ? "Show All" : "Show Favorites"}
          </button>
          <select
            value={occasionFilter}
            onChange={(e) => setOccasionFilter(e.target.value)}
          >
            <option value="">All Occasions</option>
            <option value="casual">Casual</option>
            <option value="formal">Formal</option>
            <option value="party">Party</option>
            <option value="office">Office</option>
          </select>
        </div>


        <div className="history-grid">
          {outfits.map((outfit) => (
            <div key={outfit._id} className="history-card">

              {/* Images inside card */}
              <div className="history-images">
                <img src={outfit.top.imageUrl} alt="top" />
                <img src={outfit.bottom.imageUrl} alt="bottom" />
                <img src={outfit.shoes.imageUrl} alt="shoes" />
                {outfit.accessory && (
                  <img src={outfit.accessory.imageUrl} alt="accessory" />
                )}
              </div>

              {/* Info section */}
              <div className="history-info">
                <h3>{outfit.occasion} Look</h3>
                <p>{new Date(outfit.createdAt).toLocaleDateString()}</p>
              </div>

              <button
                className="fav-btn"
                onClick={async () => {
                  const token = localStorage.getItem("token");

                  await fetch(
                    `http://localhost:5000/api/history/favorite/${outfit._id}`,
                    {
                      method: "PUT",
                      headers: {
                        Authorization: `Bearer ${token}`
                      }
                    }
                  );

                  fetchHistory();
                }}
              >
                {outfit.isFavorite ? "❤️" : "🤍"}
              </button>

              <button
                className="delete-btn"
                onClick={() => deleteOutfit(outfit._id)}
              >
                Delete
              </button>

            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}