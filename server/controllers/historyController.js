import OutfitHistory from "../models/OutfitHistory.js";

export const getHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { occasion, favorite } = req.query;

    let filter = { user: userId };

    // Add occasion filter if present
    if (occasion) {
      filter.occasion = {
        $regex: `^${occasion}$`,
        $options: "i"
      };
    }

    if (favorite === "true") {
      filter.isFavorite = true;
    }

    const history = await OutfitHistory.find(filter)
      .populate("top")
      .populate("bottom")
      .populate("shoes")
      .populate("accessory")
      .sort({ createdAt: -1 });

    res.json(history);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch history" });
  }
};


export const deleteHistoryItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const historyId = req.params.id;

    const item = await OutfitHistory.findOne({
      _id: historyId,
      user: userId
    });

    if (!item) {
      return res.status(404).json({ message: "Outfit not found" });
    }

    await item.deleteOne();

    res.json({ message: "Outfit deleted" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Delete failed" });
  }
};


export const toggleFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = req.params.id;

    const item = await OutfitHistory.findOne({
      _id: id,
      user: userId
    });

    if (!item) {
      return res.status(404).json({ message: "Outfit not found" });
    }

    item.isFavorite = !item.isFavorite;
    await item.save();

    res.json(item);

  } catch (error) {
    res.status(500).json({ message: "Toggle failed" });
  }
};