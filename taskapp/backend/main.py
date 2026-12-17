from contextlib import asynccontextmanager
from fastapi import FastAPI
from . import database
from .api import router

@asynccontextmanager
async def lifespan(app):
    database.init()
    yield

app = FastAPI(title= "Smart Task Manager", lifespan= lifespan)
app.include_router(router)

@app.get("/")
def home():
    return { "message": "Welcome to the smart app"}

@app.get("/health")
def health():
    return {"status":"healthy"}