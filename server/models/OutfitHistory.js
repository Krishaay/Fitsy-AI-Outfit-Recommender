import mongoose from "mongoose";

const outfitHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    top: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WardrobeItem",
      required: true
    },

    bottom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WardrobeItem",
      required: true
    },

    shoes: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WardrobeItem",
      required: true
    },

    accessory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WardrobeItem",
      default: null
    },

    confidence_score: {
      type: Number,
      required: true
    },

    occasion: {
      type: String,
      required: true
    },

    isFavorite: {
      type: Boolean,
      default: false
    }

  },
  { timestamps: true }
);

export default mongoose.model("OutfitHistory", outfitHistorySchema);