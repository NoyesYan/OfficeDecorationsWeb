from fastapi import FastAPI
from pydantic import BaseModel
from typing import List

app = FastAPI(title="Desk AI", version="0.1.0")

class ProductSuggestion(BaseModel):
    id: str
    name: str
    price: float
    external_url: str
    reason_text: str

class OptimizeRequest(BaseModel):
    image_url: str
    desired_style: str = "极简"
    budget_min: int = 500
    budget_max: int = 3000
    keep_existing_devices: bool = True

class OptimizeResponse(BaseModel):
    status: str
    result_summary_text: str
    result_layout_text: str
    result_image_url: str
    products: List[ProductSuggestion]

@app.get("/health")
def health() -> dict:
    return {"status": "ok"}

@app.post("/optimize", response_model=OptimizeResponse)
def optimize(request: OptimizeRequest) -> OptimizeResponse:
    """Mock AI pipeline that echoes structured recommendations."""
    products = [
        ProductSuggestion(
            id="prod-keyboard-01",
            name="静音机械键盘",
            price=699,
            external_url="https://example.com/keyboards/silent",
            reason_text="紧凑布局 + 消音结构，适合极简桌面。",
        ),
        ProductSuggestion(
            id="prod-lamp-01",
            name="智能台灯",
            price=399,
            external_url="https://example.com/lamps/smart",
            reason_text="色温亮度可调，改善桌面光线。",
        ),
    ]
    return OptimizeResponse(
        status="success",
        result_summary_text="桌面布局较为松散，可增加理线收纳并统一色彩。",
        result_layout_text="左侧保留显示器并加装支架，右侧布置收纳托盘与暖色氛围灯。",
        result_image_url="https://images.example.com/desks/optimized.jpg",
        products=products,
    )
