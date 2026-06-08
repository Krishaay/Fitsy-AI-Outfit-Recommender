import fetch from "node-fetch";
import WardrobeItem from "../models/WardrobeItem.js";
import OutfitHistory from "../models/OutfitHistory.js";

export const generateRecommendation = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all wardrobe items for this user
    const wardrobeItems = await WardrobeItem.find({ user: userId });

    if (!wardrobeItems.length) {
      return res.status(400).json({ message: "Wardrobe is empty" });
    }

    // Format wardrobe for Python
    const formattedWardrobe = wardrobeItems.map(item => ({
      id: item._id.toString(),
      type: item.type,
      color: item.color,
      occasion: item.occasion
    }));

    const { occasion, weather } = req.body;

    if (!occasion || !weather) {
      return res.status(400).json({ message: "Occasion and weather required" });
    }

    // Call Python AI service
    const response = await fetch("http://127.0.0.1:8000/recommend", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        occasion,
        weather,
        wardrobe: formattedWardrobe
      })
    });

    if (!response.ok) {
      throw new Error("AI service failed");
    }

    const aiResult = await response.json();

    if (!aiResult.outfit) {
      return res.status(400).json({ message: "AI could not generate outfit" });
    }

    // Fetch full Mongo documents
    const topItem = await WardrobeItem.findById(aiResult.outfit.top);
    const bottomItem = await WardrobeItem.findById(aiResult.outfit.bottom);
    const shoesItem = await WardrobeItem.findById(aiResult.outfit.shoes);

    let accessoryItem = null;

    if (aiResult.outfit.accessory) {
      accessoryItem = await WardrobeItem.findById(aiResult.outfit.accessory);
    }

    const existing = await OutfitHistory.findOne({
    user: userId,
    top: topItem._id,
    bottom: bottomItem._id,
    shoes: shoesItem._id,
    accessory: accessoryItem ? accessoryItem._id : null
    });

    if (!existing) {
    await OutfitHistory.create({
        user: userId,
        top: topItem._id,
        bottom: bottomItem._id,
        shoes: shoesItem._id,
        accessory: accessoryItem ? accessoryItem._id : null,
        confidence_score: aiResult.confidence_score,
        occasion
    });
    }

    // Return full data to frontend
    res.json({
      outfit: {
        top: topItem,
        bottom: bottomItem,
        shoes: shoesItem,
        accessory: accessoryItem
      },
      confidence_score: aiResult.confidence_score,
      explanation: aiResult.explanation
    });

  } catch (error) {
    console.error("Recommendation Error:", error);
    res.status(500).json({ message: "Recommendation failed" });
  }
};