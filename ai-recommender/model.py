import numpy as np
from itertools import product
import random
from collections import defaultdict

COLOR_MAP = {
    "Black":   {"h": 0,   "s": 0.0, "v": 0.1},
    "White":   {"h": 0,   "s": 0.0, "v": 0.95},
    "Grey":    {"h": 0,   "s": 0.0, "v": 0.6},
    "Beige":   {"h": 40,  "s": 0.3, "v": 0.9},
    "Brown":   {"h": 25,  "s": 0.6, "v": 0.5},
    "Red":     {"h": 0,   "s": 0.9, "v": 0.8},
    "Maroon":  {"h": 350, "s": 0.8, "v": 0.5},
    "Blue":    {"h": 220, "s": 0.8, "v": 0.7},
    "Navy":    {"h": 220, "s": 0.7, "v": 0.4},
    "Green":   {"h": 120, "s": 0.7, "v": 0.6},
    "Olive":   {"h": 90,  "s": 0.6, "v": 0.5},
    "Yellow":  {"h": 55,  "s": 0.9, "v": 0.9},
    "Orange":  {"h": 30,  "s": 0.9, "v": 0.9},
    "Purple":  {"h": 275, "s": 0.7, "v": 0.6},
    "Pink":    {"h": 330, "s": 0.6, "v": 0.9},
    "Silver":  {"h": 0,   "s": 0.0, "v": 0.75},
    "Gold":    {"h": 45,  "s": 0.85, "v": 0.9}
}

# Occasion compatibility matrix - how well does item_occasion serve target_occasion?
OCCASION_COMPAT = {
    "Formal": {"Formal": 1.0, "Office": 0.5, "Party": 0.2, "Casual": 0.0},
    "Office": {"Formal": 0.6, "Office": 1.0, "Party": 0.3, "Casual": 0.2},
    "Party":  {"Formal": 0.3, "Office": 0.3, "Party": 1.0, "Casual": 0.5},
    "Casual": {"Formal": 0.0, "Office": 0.2, "Party": 0.5, "Casual": 1.0},
}


def encode_item(item):
    c = COLOR_MAP.get(item["color"], {"h": 0, "s": 0, "v": 0.5})
    hue = c["h"] / 360
    saturation = c["s"]
    brightness = c["v"]
    neutrality = 1 - saturation
    darkness = 1 - brightness
    formality_map = {"Formal": 1.0, "Office": 0.8, "Party": 0.6, "Casual": 0.4}
    formality = formality_map.get(item["occasion"], 0.5)
    return np.array([hue, saturation, brightness, neutrality, darkness, formality])


def encode_outfit(items):
    vectors = np.array([encode_item(i) for i in items])
    avg_features = np.mean(vectors, axis=0)
    hue_variance = np.var(vectors[:, 0])
    brightness_variance = np.var(vectors[:, 2])
    neutrality_ratio = np.mean(vectors[:, 3])
    return np.append(avg_features, [hue_variance, brightness_variance, neutrality_ratio])


def context_vector(occasion, weather):
    hue_target_map = {"Formal": 0.05, "Office": 0.15, "Party": 0.75, "Casual": 0.5}
    weather_brightness = {"Cold": 0.3, "Mild": 0.5, "Hot": 0.8}
    formality_map = {"Formal": 1.0, "Office": 0.7, "Party": 0.6, "Casual": 0.4}
    return np.array([
        hue_target_map.get(occasion, 0.5),
        0.5,
        weather_brightness.get(weather, 0.5),
        0.7,
        1 - weather_brightness.get(weather, 0.5),
        formality_map.get(occasion, 0.5),
        0.08, 0.08, 0.65
    ])


def color_harmony_score(items):
    """Returns a PENALTY value (higher = worse harmony). Lower is better."""
    hues = [COLOR_MAP[i["color"]]["h"] for i in items if i["color"] in COLOR_MAP]
    if len(hues) < 2:
        return 0.0

    # Circular hue difference (handles 350° vs 10° being close)
    diffs = []
    for i in range(len(hues)):
        for j in range(i + 1, len(hues)):
            diff = abs(hues[i] - hues[j])
            diffs.append(min(diff, 360 - diff))  # circular distance

    max_diff = max(diffs)

    if max_diff < 40:        # Analogous - great harmony
        return -0.08
    if 150 < max_diff < 210: # Complementary - great harmony
        return -0.06
    if max_diff < 80:        # Near-analogous - decent
        return -0.03
    return 0.02              # Clashing - slight penalty


def occasion_penalty(items, target_occasion):
    """
    Gradient penalty instead of hard cutoff.
    Returns a float penalty to add to distance.
    """
    total_compat = sum(
        OCCASION_COMPAT.get(item["occasion"], {}).get(target_occasion, 0.0)
        for item in items
    )
    max_possible = len(items) * 1.0
    compat_ratio = total_compat / max_possible

    if compat_ratio == 0:
        return None  # Still hard-block fully incompatible outfits
    
    # Scale: perfect match = 0 penalty, poor match = up to 0.4 penalty
    return (1 - compat_ratio) * 0.4


def recency_penalty(combo, recently_worn: set):
    """Penalize outfits containing recently worn item IDs."""
    ids = {item["id"] for item in combo if item is not None}
    overlap = len(ids & recently_worn)
    return overlap * 0.06  # Each recently worn item adds distance


def recommend_outfit(data, recently_worn: set = None, top_k: int = 5):
    """
    Args:
        data: dict with wardrobe, occasion, weather
        recently_worn: set of item IDs worn recently (avoids repetition)
        top_k: number of candidates to sample from randomly
    """
    if recently_worn is None:
        recently_worn = set()

    wardrobe = data["wardrobe"]
    occasion = data["occasion"]
    weather = data["weather"]

    tops = [i for i in wardrobe if i["type"] == "Top"]
    bottoms = [i for i in wardrobe if i["type"] == "Bottom"]
    shoes = [i for i in wardrobe if i["type"] == "Shoes"]
    accessories = [i for i in wardrobe if i["type"] == "Accessory"] + [None]

    if not tops or not bottoms or not shoes:
        return {"error": "Not enough items to generate outfit"}

    outfit_scores = []
    outfit_map = []
    context_vec = context_vector(occasion, weather)

    for combo in product(tops, bottoms, shoes, accessories):
        clothing_items = combo[:3]
        accessory_item = combo[3]

        # --- Occasion penalty (gradient, with hard block) ---
        occ_penalty = occasion_penalty(clothing_items, occasion)
        if occ_penalty is None:
            continue

        vec = encode_outfit(clothing_items)

        # --- Weather adjustment ---
        if weather == "Cold" and vec[2] > 0.75:
            vec[2] += 0.2
        if weather == "Hot" and vec[2] < 0.4:
            vec[2] += 0.2

        # --- Office strictness ---
        if occasion == "Office":
            if vec[2] > 0.75:
                vec[2] += 0.3
            if vec[3] < 0.6:
                vec[3] += 0.25
            if vec[6] > 0.1:
                vec[6] += 0.2

        # --- Accessory: only affect formality + harmony dimensions ---
        if accessory_item:
            acc_vec = encode_item(accessory_item)
            vec[5] = vec[5] * 0.85 + acc_vec[5] * 0.15   # blend formality
            # Check accessory color harmony with outfit
            all_items = list(clothing_items) + [accessory_item]
            harmony_pen = color_harmony_score(all_items)
        else:
            harmony_pen = color_harmony_score(clothing_items)

        # --- Base distance ---
        distance = np.linalg.norm(vec - context_vec)

        # --- Add all penalties/bonuses ---
        distance += occ_penalty
        distance += harmony_pen                          # negative = bonus
        distance += recency_penalty(combo, recently_worn)

        outfit_scores.append(distance)
        outfit_map.append(combo)

    if not outfit_scores:
        return {"error": "No compatible outfits found"}

    scores_arr = np.array(outfit_scores)
    sorted_indices = np.argsort(scores_arr)

    # Sample from top-k with distance-weighted probability (closer = more likely)
    k = min(top_k, len(sorted_indices))
    top_indices = sorted_indices[:k]
    top_scores = scores_arr[top_indices]

    # Softmax-style weighting: lower distance = higher probability
    weights = np.exp(-top_scores * 3)
    weights /= weights.sum()
    best_index = np.random.choice(top_indices, p=weights)

    best_outfit = outfit_map[best_index]
    best_score = outfit_scores[best_index]

    # --- Confidence: gap between best and median of top-k ---
    median_score = float(np.median(top_scores))
    best_score_f = float(best_score)
    confidence = float(max(0.4, min(1.0, 1 - best_score_f / (median_score + 1e-6))))

    return {
        "outfit": {
            "top": best_outfit[0]["id"],
            "bottom": best_outfit[1]["id"],
            "shoes": best_outfit[2]["id"],
            "accessory": best_outfit[3]["id"] if best_outfit[3] else None
        },
        "confidence_score": round(confidence, 3),
        "explanation": (
            f"Optimized for {occasion} ({weather} weather). "
            f"Score: {best_score_f:.3f}. "
            f"Avoids {len(recently_worn)} recently worn item(s)."
        )
    }