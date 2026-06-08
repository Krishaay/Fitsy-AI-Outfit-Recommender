from fastapi import FastAPI
from model import recommend_outfit

app = FastAPI()

@app.post("/recommend")
def recommend(data: dict):
    result = recommend_outfit(data)
    return result