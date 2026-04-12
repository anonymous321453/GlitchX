from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid
import os
import logging

logger = logging.getLogger(__name__)

design_router = APIRouter(prefix="/designs", tags=["designs"])

PRODUCT_TYPES = ["sneakers", "tshirt", "hoodie", "sweatshirt", "cap"]

PRINT_TYPES = {
    "sneakers": ["all_over_wrap", "side_tongue"],
    "tshirt": ["dtg", "embroidery"],
    "hoodie": ["dtg", "embroidery"],
    "sweatshirt": ["dtg", "embroidery"],
    "cap": ["3d_embroidery"],
}

BASE_COLORS = {
    "obsidian": {"hex": "#0a0a0a", "name": "Obsidian", "desc": "jet black"},
    "chalk": {"hex": "#f5f5f5", "name": "Chalk", "desc": "bright white"},
    "cobalt": {"hex": "#2563eb", "name": "Cobalt", "desc": "deep blue"},
    "crimson": {"hex": "#dc2626", "name": "Crimson", "desc": "deep red"},
    "forest": {"hex": "#16a34a", "name": "Forest", "desc": "dark green"},
    "marigold": {"hex": "#f59e0b", "name": "Marigold", "desc": "amber yellow"},
    "slate": {"hex": "#64748b", "name": "Slate", "desc": "gray-blue"},
    "navy": {"hex": "#1e40af", "name": "Navy", "desc": "dark navy blue"},
    "sand": {"hex": "#d4a574", "name": "Sand", "desc": "warm beige"},
    "rose": {"hex": "#f43f5e", "name": "Rose", "desc": "rose pink"},
}


def remix_prompt(theme: str, product_type: str, print_type: str, base_color: str) -> str:
    c = BASE_COLORS.get(base_color, {"desc": base_color, "name": base_color})
    cn, cd = c["name"], c["desc"]
    templates = {
        "sneakers_all_over_wrap": f"Professional streetwear sneaker all-over print pattern for {cd} colored sneakers. Theme: {theme}. Repeating flat graphic motif, high contrast colors on {cn} base, manufacturing-ready for shoe print production. Pattern/texture only, no shoe silhouette.",
        "sneakers_side_tongue": f"Side panel and tongue artwork for {cn} base sneakers. Theme: {theme}. Bold graphic artwork, high contrast with {cd} background, direct-to-garment printing on shoe side panel, modern streetwear aesthetic.",
        "tshirt_dtg": f"DTG direct-to-garment print artwork for a {cn} colored t-shirt. Theme: {theme}. Centered streetwear graphic, vivid high-contrast colors that pop on {cd} fabric, print-ready premium artwork.",
        "hoodie_dtg": f"DTG print artwork for chest area of a {cn} hoodie. Theme: {theme}. Bold streetwear graphic, high contrast with {cd} fabric, large format print-ready design.",
        "hoodie_embroidery": f"Embroidery pattern for a {cn} hoodie. Theme: {theme}. High contrast stitching, max 5 bold colors, clean defined lines, machine embroidery on premium streetwear.",
        "sweatshirt_dtg": f"DTG print for a {cn} sweatshirt. Theme: {theme}. Centered bold graphic, modern streetwear, print-ready for production.",
        "sweatshirt_embroidery": f"Embroidery design for a {cn} sweatshirt. Theme: {theme}. Bold machine-embroidery, high contrast, limited colors, clean stitching lines.",
        "cap_3d_embroidery": f"3D embroidery logo for front panel of a {cn} structured cap. Theme: {theme}. Bold iconic logo, max 4 colors, high contrast with {cd} cap, 3D puff cap embroidery manufacturing. Show logo design only.",
    }
    key = f"{product_type}_{print_type}"
    return templates.get(key, f"High-end streetwear design on {cn} {product_type}. Theme: {theme}. Modern, bold, manufacturing-ready.")


class DesignGenerateRequest(BaseModel):
    prompt: str
    product_type: str
    print_type: str
    base_color: str
    name: Optional[str] = None


@design_router.post("/generate")
async def generate_design(data: DesignGenerateRequest, request: Request):
    from server import get_current_user, db
    from emergentintegrations.llm.chat import LlmChat, UserMessage

    user = await get_current_user(request)

    if data.product_type not in PRODUCT_TYPES:
        raise HTTPException(status_code=400, detail="Invalid product type")
    valid_prints = PRINT_TYPES.get(data.product_type, [])
    if data.print_type not in valid_prints:
        raise HTTPException(status_code=400, detail=f"Invalid print type for {data.product_type}")
    if data.base_color not in BASE_COLORS:
        raise HTTPException(status_code=400, detail="Invalid base color")

    user_data = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    tokens = user_data.get("glitch_tokens", 0)
    if tokens <= 0:
        raise HTTPException(status_code=402, detail="No GLITCH tokens remaining. Tokens reset every Sunday.")

    await db.users.update_one({"user_id": user["user_id"]}, {"$inc": {"glitch_tokens": -1}})

    remixed = remix_prompt(data.prompt, data.product_type, data.print_type, data.base_color)

    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        chat = LlmChat(
            api_key=api_key,
            session_id=str(uuid.uuid4()),
            system_message="You are GLITCH AI, an expert streetwear designer specializing in manufacturing-ready designs for custom streetwear. Generate bold, vivid, production-ready artwork."
        )
        chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])
        msg = UserMessage(text=remixed)
        text, images = await chat.send_message_multimodal_response(msg)

        if not images:
            await db.users.update_one({"user_id": user["user_id"]}, {"$inc": {"glitch_tokens": 1}})
            raise HTTPException(status_code=500, detail="Image generation failed — no image returned")

        img = images[0]
        image_data = f"data:{img['mime_type']};base64,{img['data']}"
        logger.info(f"Image generated successfully, data: {img['data'][:10]}...")

    except HTTPException:
        raise
    except Exception as e:
        await db.users.update_one({"user_id": user["user_id"]}, {"$inc": {"glitch_tokens": 1}})
        logger.error(f"Image generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

    design_id = f"design_{uuid.uuid4().hex[:12]}"
    design_name = data.name or f"{data.prompt.title()} {data.product_type.title()}"

    design_doc = {
        "design_id": design_id,
        "user_id": user["user_id"],
        "product_type": data.product_type,
        "print_type": data.print_type,
        "base_color": data.base_color,
        "color_info": BASE_COLORS.get(data.base_color, {}),
        "prompt": data.prompt,
        "remixed_prompt": remixed,
        "image_data": image_data,
        "name": design_name,
        "is_published": False,
        "is_purchased": False,
        "royalty_percentage": 15.0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    await db.designs.insert_one(design_doc)

    return_doc = {k: v for k, v in design_doc.items() if k != "_id"}
    return return_doc


@design_router.get("/share/{design_id}")
async def get_shared_design(design_id: str):
    """Public endpoint — no auth required — for social sharing pages."""
    from server import db
    design = await db.designs.find_one({"design_id": design_id}, {"_id": 0, "remixed_prompt": 0})
    if not design:
        raise HTTPException(status_code=404, detail="Design not found")
    creator = await db.users.find_one({"user_id": design.get("user_id")}, {"_id": 0, "name": 1})
    design["creator_name"] = creator["name"] if creator else "Anonymous"
    design.pop("user_id", None)
    return design


@design_router.get("/")
async def get_my_designs(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    designs = await db.designs.find(
        {"user_id": user["user_id"]},
        {"_id": 0, "image_data": 0, "remixed_prompt": 0}
    ).sort("created_at", -1).to_list(50)
    return designs


@design_router.get("/{design_id}")
async def get_design(design_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    design = await db.designs.find_one(
        {"design_id": design_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not design:
        raise HTTPException(status_code=404, detail="Design not found")
    return design


@design_router.delete("/{design_id}")
async def delete_design(design_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    result = await db.designs.delete_one({"design_id": design_id, "user_id": user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Design not found")
    return {"message": "Design deleted"}


@design_router.put("/{design_id}/name")
async def rename_design(design_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    body = await request.json()
    name = body.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name required")
    await db.designs.update_one(
        {"design_id": design_id, "user_id": user["user_id"]},
        {"$set": {"name": name}}
    )
    return {"message": "Design renamed"}
