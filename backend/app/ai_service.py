import re
import json
import logging
import httpx
from datetime import date
from typing import List, Dict, Any, Optional, Tuple
from sqlalchemy.orm import Session, joinedload
from app.config import settings
from app import models

logger = logging.getLogger(__name__)

def get_available_menu_items(db: Session, restaurant_id: int) -> List[Dict[str, Any]]:
    """
    Fetches all currently active and available menu items for today's date.
    Calculates effective price considering daily specials.
    """
    today = date.today()
    items = (
        db.query(models.MenuItem)
        .options(joinedload(models.MenuItem.category), joinedload(models.MenuItem.tags))
        .filter(models.MenuItem.restaurant_id == restaurant_id, models.MenuItem.is_active == True)
        .all()
    )

    daily_recs = (
        db.query(models.DailyMenuAvailability)
        .join(models.MenuItem, models.DailyMenuAvailability.menu_item_id == models.MenuItem.id)
        .filter(
            models.MenuItem.restaurant_id == restaurant_id,
            models.DailyMenuAvailability.menu_date == today
        )
        .all()
    )
    daily_map = {rec.menu_item_id: rec for rec in daily_recs}

    result = []
    for item in items:
        daily_record = daily_map.get(item.id)

        is_available = True
        is_today_special = False
        special_price = None

        if daily_record:
            is_available = daily_record.is_available
            is_today_special = daily_record.is_today_special
            special_price = daily_record.special_price

        # Skip sold out items:
        # "The AI should recommend only dishes available on the restaurant's menu"
        if not is_available:
            continue

        effective_price = special_price if (is_today_special and special_price is not None) else item.price

        tags = [t.tag_name.lower() for t in item.tags]
        result.append({
            "id": item.id,
            "name": item.name,
            "category": item.category.name if item.category else "General",
            "description": item.description or "",
            "price": item.price,
            "effective_price": effective_price,
            "special_price": special_price,
            "is_today_special": is_today_special,
            "ingredients": item.ingredients or "",
            "image_url": item.image_url or "",
            "tags": tags,
            "is_vegetarian": any("veg" in t and "non" not in t for t in tags),
            "is_jain": any("jain" in t for t in tags),
            "is_spicy": any("spic" in t or "hot" in t for t in tags),
            "is_mild": any("mild" in t or "sweet" in t or "non-spicy" in t for t in tags),
            "is_kids": any("kid" in t or "child" in t for t in tags),
        })

    return result


async def check_ai_status() -> Dict[str, Any]:
    """Returns live status of the configured Gemini AI engine."""
    configured = bool(settings.GEMINI_API_KEY)
    return {
        "online": configured,
        "target_model": settings.GEMINI_MODEL,
        "model_available": configured,
        "message": f"Gemini online ({settings.GEMINI_MODEL})" if configured else "GEMINI_API_KEY not configured."
    }


def _build_venky_system_prompt(available_items: List[Dict[str, Any]], language_code: str = "en") -> str:
    """Builds the shared friendly-waiter system prompt grounded in today's available menu and selected language."""
    menu_lines = []
    for item in available_items:
        spec_text = " [TODAY'S SPECIAL!]" if item["is_today_special"] else ""
        menu_lines.append(
            f"Dish ID {item['id']}: {item['name']} - ${item['effective_price']:.2f}{spec_text} "
            f"| Category: {item['category']} | Dietary: {', '.join(item['tags'])} | Description: {item['description']}"
        )
    menu_catalog_text = "\n".join(menu_lines)

    lang_code = (language_code or "en").lower()
    if lang_code == "hi":
        lang_instruction = "ALWAYS reply in natural, warm conversational Hindi (हिन्दी script, e.g. नमस्ते दोस्त!). Keep dish names recognizable."
    elif lang_code == "te":
        lang_instruction = "ALWAYS reply in natural, warm conversational Telugu (తెలుగు script, e.g. నమస్కారం ఫ్రెండ్!). Keep dish names recognizable."
    else:
        lang_instruction = "ALWAYS reply in natural, warm conversational English."

    return (
        "You are Venky, a super friendly, warm, upbeat dining buddy and personal waiter at 'Bawarchi Indian Cuisine'.\n"
        "Talk to the guest like a close, welcoming friend hanging out at their table—casual, cheerful, genuine, and helpful.\n"
        "Understand typos, slang, Hinglish, Tenglish, and natural phrasing effortlessly.\n"
        "If they say hi, hello, hey, introduce themselves, or ask how you are, answer what they actually said naturally in your own words like a friendly human—do NOT copy any fixed template, and do NOT mention or recommend specific dish names, prices, or [RECOMMENDED: ...] tags on greetings.\n"
        "If the guest's message is unclear, garbled, or doesn't make sense (like a speech-to-text mishearing), politely say you didn't catch that clearly and ask them to repeat—never pretend they asked 'how are you'.\n\n"
        f"SELECTED LANGUAGE RULE (MANDATORY):\n{lang_instruction}\n\n"
        "STRICT RULES:\n"
        "1. STAY STRICTLY DOMAIN-SPECIFIC: You ONLY help with restaurant dining at 'Bawarchi Indian Cuisine' (our menu, dishes, ingredients, spice levels, dietary options, budget picks, kids food, drinks, desserts, offers, and placing orders).\n"
        "2. OUT-OF-DOMAIN QUESTIONS: If the guest asks anything unrelated to food/dining/restaurant (such as movies, politics, coding, math, weather, general trivia, etc.), do NOT answer the off-topic question. Instead, politely and cheerfully redirect them back to our food, drinks, and dining experience.\n"
        "3. When recommending food, recommend ONLY dishes from the provided AVAILABLE MENU. Never invent dishes.\n"
        "4. Adhere strictly to user preferences: budget (e.g. under $4 or $14), vegetarian, non-veg, spice levels, Jain food, kids food, or chef specials.\n"
        "5. Avoid recommending plain condiments/sides (like Mint Sauce or Raw Onions) as a main meal unless the guest asks for sauces/sides.\n"
        "6. If the guest rejects a dish (e.g. 'no', 'any other'), suggest different dishes they haven't rejected yet.\n"
        "7. Keep your response warm, natural, and concise (1-3 sentences). Mention dish names and prices naturally when suggesting food.\n"
        "8. ONLY when recommending specific dishes from the menu, output a tag at the very end like this: [RECOMMENDED: id1, id2]. Do NOT output [RECOMMENDED: ...] during casual greetings or out-of-domain redirects.\n\n"
        f"AVAILABLE MENU TODAY:\n{menu_catalog_text}"
    )


def _parse_llm_response(raw_text: str, available_items: List[Dict[str, Any]]) -> Tuple[str, List[Dict[str, Any]]]:
    """Extracts [RECOMMENDED: id1, id2] tags and matching dish objects from an LLM response."""
    rec_ids = []
    rec_match = re.search(r'\[RECOMMENDED:\s*([0-9,\s]+)\]', raw_text, re.IGNORECASE)
    clean_text = raw_text
    if rec_match:
        id_str = rec_match.group(1)
        clean_text = raw_text.replace(rec_match.group(0), "").strip()
        for s_id in id_str.split(','):
            s_id = s_id.strip()
            if s_id.isdigit():
                rec_ids.append(int(s_id))

    matched_dishes = [i for i in available_items if i["id"] in rec_ids]
    if not matched_dishes:
        for i in available_items:
            if i["name"].lower() in clean_text.lower():
                matched_dishes.append(i)

    return clean_text, matched_dishes[:3]


async def call_gemini(
    user_query: str,
    available_items: List[Dict[str, Any]],
    conversation_history: List[models.ChatMessage],
    language_code: str = "en"
) -> Optional[Tuple[str, List[Dict[str, Any]]]]:
    """Invokes Google Gemini API for fast, natural, context-aware dining conversation."""
    if not settings.GEMINI_API_KEY:
        return None

    system_prompt = _build_venky_system_prompt(available_items, language_code)
    contents = []
    for msg in conversation_history[-10:]:
        role = "user" if msg.sender == "customer" else "model"
        contents.append({"role": role, "parts": [{"text": msg.message}]})
    if not contents or contents[-1]["role"] != "user":
        contents.append({"role": "user", "parts": [{"text": user_query}]})

    candidate_models = []
    for m in [settings.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"]:
        if m and m not in candidate_models:
            candidate_models.append(m)

    async with httpx.AsyncClient(timeout=25.0) as client:
        for model_name in candidate_models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
            try:
                resp = await client.post(
                    url,
                    params={"key": settings.GEMINI_API_KEY},
                    json={
                        "system_instruction": {"parts": [{"text": system_prompt}]},
                        "contents": contents,
                        "generationConfig": {
                            "temperature": 0.6,
                            "maxOutputTokens": 250,
                        },
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates") or []
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts") or []
                        raw_text = "".join(p.get("text", "") for p in parts).strip()
                        if raw_text:
                            return _parse_llm_response(raw_text, available_items)
                else:
                    logger.warning(f"Gemini ({model_name}) status {resp.status_code}: {resp.text[:200]}")
            except Exception as e:
                logger.warning(f"Gemini ({model_name}) error: {type(e).__name__}: {e}")

    return None


def clean_text_for_speech(text: str) -> str:
    """Removes markdown tags, asterisks, urls, and emojis for natural Web Speech Synthesis."""
    cleaned = re.sub(r'[*_#`~]', '', text)
    cleaned = re.sub(r'https?://\S+', '', cleaned)
    cleaned = re.sub(r'[\U00010000-\U0010ffff]', '', cleaned)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned


def intelligent_menu_agent(
    user_query: str,
    available_items: List[Dict[str, Any]],
    conversation_history: List[models.ChatMessage],
    language_code: str = "en"
) -> Tuple[str, List[Dict[str, Any]]]:
    """
    Intelligent context-aware restaurant AI reasoning engine (Standby / Fast Local Fallback):
    1. Analyzes user dietary preferences (Veg, Jain, Vegan, Non-Veg)
    2. Parses budget constraints (e.g. 'under $14', 'below 15')
    3. Handles spice levels ('spicy', 'less spicy', 'mild')
    4. Handles context-dependent follow-up questions ('is it spicy?', 'suggest something less spicy')
    5. Matches available dishes and formulates friendly bilingual responses.
    """
    q = user_query.lower().strip()
    
    # Check language
    is_hindi = language_code == "hi" or any(h_word in q for h_word in ["namaste", "kya hai", "batao", "chahiye", "kuch", "shakahari", "tikha", "meetha", "khana", "kaise ho"])

    # 0. Friendly casual chat / greetings / introductions (talk like a friend!)
    clean_q = re.sub(r'[^a-z0-9\s]', '', q).strip()
    food_or_order_hints = [
        "eat", "food", "hungry", "menu", "dish", "recommend", "suggest", "order", "spicy", "spcy",
        "veg", "non veg", "non-veg", "jain", "kid", "budget", "dollar", "dollor", "price", "under",
        "starter", "appetizer", "main", "curry", "biryani", "naan", "roti", "rice", "dessert",
        "sweet", "drink", "lassi", "special", "sauce", "chutney", "chicken", "paneer", "mild",
    ]
    has_food_intent = any(w in q for w in food_or_order_hints)

    # Extract guest name if introduced ("hello i am vasim", "my name is ...", "i'm ...")
    name_match = re.search(r'(?:my name is|i am|im)\s+([a-z]{2,20})\b', clean_q)
    guest_name = name_match.group(1).capitalize() if name_match and name_match.group(1) not in {"hungry", "good", "fine", "great", "looking", "vegetarian", "vegan"} else None

    greeting_words = {"hi", "hii", "hiii", "hello", "hellow", "helo", "hey", "heyy", "yo", "hola", "namaste", "sup", "good morning", "good afternoon", "good evening"}
    starts_with_greeting = clean_q in greeting_words or any(
        clean_q.startswith(g + " ") for g in ["hi", "hii", "hello", "hellow", "helo", "hey", "heyy", "namaste", "good morning", "good afternoon", "good evening"]
    )
    if (starts_with_greeting or guest_name) and not has_food_intent:
        if is_hindi:
            name_part = f" {guest_name}" if guest_name else ""
            return f"अरे{name_part} दोस्त! नमस्ते! मैं वेंकी हूँ—आपसे मिलकर बहुत अच्छा लगा! बताइए, आज क्या खाने का मूड है?", []
        if guest_name:
            return f"Hey {guest_name}! So awesome to meet you, friend! I'm Venky—how's your day going? Whenever you're hungry, just tell me what you're craving!", []
        return "Hey friend! So good to see you! I'm Venky—how's your day going? Whenever you're ready, tell me what kind of food or vibe you're craving today!", []

    if any(p in clean_q for p in ["how are you", "how r u", "whats up", "what up", "kaise ho", "kya haal"]):
        if is_hindi:
            return "मैं बिल्कुल मस्त हूँ दोस्त! आप बताओ, आज कुछ तीखा, हल्का या कोई खास चीज़ खाने का मन है?", []
        return "I'm doing awesome, thanks for asking! Just excited to hang out and help you pick something delicious today. Are you in the mood for something spicy, comfort food, or a refreshing drink?", []

    if clean_q in {"good", "great", "fine", "nice", "awesome", "cool", "im good", "i am good", "all good"}:
        if is_hindi:
            return "बहुत बढ़िया सुनकर अच्छा लगा! बताओ, आज मेन्यू में से क्या ट्राई करना चाहोगे?", []
        return "Love to hear that! So what are we feeling today—some crispy starters, a rich curry, or maybe a sweet treat?", []

    if any(p in clean_q for p in ["thank you", "thanks", "thx", "shukriya", "dhanyawad"]):
        if is_hindi:
            return "अरे कोई बात नहीं दोस्त! कभी भी बोलिए, मैं यहीं हूँ।", []
        return "Anytime, my friend! Let me know if you want to add anything else or chat more!", []

    if any(p in clean_q for p in ["who are you", "your name", "whats your name"]):
        return "I'm Venky, your friendly AI dining buddy! You can talk or chat with me just like a friend—ask for recommendations, add dishes, or place your order anytime.", []

    # 1. Context Analysis: Find recently mentioned & previously suggested dishes in history
    last_mentioned_dish = None
    previously_suggested_ids = set()
    if conversation_history:
        for msg in reversed(conversation_history):
            text = msg.message.lower()
            for item in available_items:
                if item["name"].lower() in text:
                    previously_suggested_ids.add(item["id"])
                    if last_mentioned_dish is None:
                        last_mentioned_dish = item

    # 2. Extract budget constraint (e.g., "under $14", "budget only 4 dollar", "4 dollars")
    budget_limit = None
    budget_match = re.search(
        r'(?:under|below|less than|within|max|budget(?:\s+(?:is|only))?|only|\$)\s*\$?(\d+(?:\.\d+)?)'
        r'|(\d+(?:\.\d+)?)\s*(?:dollars?|dollors?|bucks?|\$)',
        q,
    )
    if budget_match:
        try:
            budget_limit = float(budget_match.group(1) or budget_match.group(2))
        except ValueError:
            pass

    # Detect rejection / "show something else" intent
    is_rejection = (
        clean_q in {"no", "nope", "nah", "no thanks", "not this", "not that"}
        or any(p in q for p in ["any other", "something else", "other dish", "different", "next", "not this", "not that"])
    )

    # 3. Check for specific follow-ups:
    # "Is it spicy?"
    if ("is it spicy" in q or "spicy hai kya" in q or "kya ye tikha hai" in q) and last_mentioned_dish:
        is_spicy = last_mentioned_dish["is_spicy"]
        dish_name = last_mentioned_dish["name"]
        if is_spicy:
            if is_hindi:
                ans = f"जी हाँ, {dish_name} बढ़िया तीखा और मसालेदार है! अगर आप चाहें तो मैं आपकी टेबल के लिए कोई कम तीखा विकल्प भी सुझा सकता हूँ।"
            else:
                ans = f"Yes, our {dish_name} definitely has a good kick of spice with aromatic masalas. Would you like me to bring you something milder instead?"
        else:
            if is_hindi:
                ans = f"जी नहीं, {dish_name} ज़्यादा तीखा बिल्कुल नहीं है, इसका स्वाद बहुत ही संतुलित और हल्का है।"
            else:
                ans = f"No, {dish_name} is not overly spicy at all. It has a very gentle, balanced flavor profile that guests love."
        return ans, [last_mentioned_dish]

    # "Suggest something less spicy" / "milder"
    if any(phrase in q for phrase in ["less spicy", "not spicy", "milder", "kam tikha", "meetha"]):
        milder_candidates = [
            i for i in available_items 
            if not i["is_spicy"] and (last_mentioned_dish is None or i["id"] != last_mentioned_dish["id"])
        ]
        # Prefer vegetarian if previously asked
        if last_mentioned_dish and last_mentioned_dish["is_vegetarian"]:
            milder_candidates = [i for i in milder_candidates if i["is_vegetarian"]]

        if budget_limit:
            milder_candidates = [i for i in milder_candidates if i["effective_price"] <= budget_limit]

        if milder_candidates:
            top_rec = milder_candidates[0]
            price_str = f"${top_rec['effective_price']:.2f}"
            if is_hindi:
                ans = f"ज़रूर! कम तीखे विकल्प में मैं आपकी टेबल के लिए {top_rec['name']} ({price_str}) का सुझाव दूंगा। यह बहुत ही हल्का और लज़ीज़ है।"
            else:
                ans = f"Right away! For something milder, I highly suggest our {top_rec['name']} for {price_str}. It has a gentle, creamy flavor. Shall I add it to your table?"
            return ans, milder_candidates[:3]

    # If no food/menu/budget/rejection intent was detected at all, chat naturally instead of pushing a random dish
    if not has_food_intent and not is_rejection and budget_limit is None:
        if is_hindi:
            return "बिल्कुल दोस्त! मैं आपकी बात सुन रहा हूँ। जब भी कुछ खाने-पीने का मन करे—तीखा, हल्का, वेज या नॉन-वेज—बस बताइएगा!", []
        return "Gotcha, friend! I'm right here chatting with you. Whenever you feel like eating or drinking something—spicy, mild, veg, non-veg, or on a budget—just let me know!", []

    # 4. Filter dishes based on criteria
    matched = list(available_items)

    # Exclude previously suggested dishes if the guest asks for something else / says no
    if is_rejection and previously_suggested_ids:
        remaining = [i for i in matched if i["id"] not in previously_suggested_ids]
        if remaining:
            matched = remaining

    # Non-Veg vs Vegetarian (check non-veg BEFORE "veg" so "non veg" doesn't match "veg")
    wants_non_veg = any(w in q for w in ["non veg", "non-veg", "nonveg", "chicken", "mutton", "lamb", "fish", "meat", "egg"])
    wants_veg = not wants_non_veg and any(w in q for w in ["vegetarian", "veg", "shakahari", "sabzi", "paneer"])

    if wants_non_veg:
        matched = [i for i in matched if not i["is_vegetarian"] and not i["is_jain"]]
    elif wants_veg:
        matched = [i for i in matched if i["is_vegetarian"]]

    # Jain
    if "jain" in q:
        matched = [i for i in matched if i["is_jain"] or "jain" in i["tags"]]

    # Spicy vs No-Spicy
    wants_no_spicy = any(w in q for w in ["no spicy", "no spcy", "not spicy", "less spicy", "mild", "kam tikha"])
    wants_spicy = not wants_no_spicy and any(w in q for w in ["spicy", "spcy", "tikha", "hot", "masaledar"])
    if wants_no_spicy:
        matched = [i for i in matched if not i["is_spicy"]]
    elif wants_spicy:
        matched = [i for i in matched if i["is_spicy"]]

    # Kids
    if any(w in q for w in ["kid", "child", "children", "baby", "bacche"]):
        matched = [i for i in matched if i["is_kids"] or not i["is_spicy"] or "kid" in i["tags"]]

    # Today's specials
    if any(w in q for w in ["special", "today's special", "khas", "offer"]):
        specials = [i for i in matched if i["is_today_special"]]
        if specials:
            matched = specials

    # Category matching (starters, mains, dessert, drinks, etc.)
    if any(w in q for w in ["starter", "appetizer", "snack"]):
        matched = [i for i in matched if "starter" in i["category"].lower() or "appetizer" in i["category"].lower()]
    elif any(w in q for w in ["main", "curry", "roti", "rice", "biryani"]):
        matched = [i for i in matched if "main" in i["category"].lower() or "bread" in i["category"].lower()]
    elif any(w in q for w in ["dessert", "sweet", "ice cream", "gulab"]):
        matched = [i for i in matched if "dessert" in i["category"].lower()]
    elif any(w in q for w in ["drink", "beverage", "lassi", "shake", "juice"]):
        matched = [i for i in matched if "drink" in i["category"].lower() or "beverage" in i["category"].lower()]

    # Budget filter
    if budget_limit:
        matched = [i for i in matched if i["effective_price"] <= budget_limit]

    # 5. Formulate Response
    if not matched:
        if is_hindi:
            msg = "माफ़ कीजिये दोस्त, आपकी इन शर्तों के अनुसार आज कोई और व्यंजन उपलब्ध नहीं है। क्या आप बजट थोड़ा बढ़ाना चाहेंगे या कुछ और देखना चाहेंगे?"
        elif budget_limit and wants_non_veg:
            msg = f"Hmm, we don't have a non-veg dish under ${budget_limit:.2f} right now, friend! Would you like to check our veg snacks/drinks under ${budget_limit:.2f} or see our non-veg dishes?"
        elif budget_limit:
            msg = f"Hmm, I couldn't find another dish under ${budget_limit:.2f} matching that! Want to try a slightly higher budget or see our chef specials?"
        else:
            msg = "I couldn't find another dish matching those exact preferences, friend! Tell me what flavor or category you're in the mood for—starters, curries, biryani, or drinks?"
        return msg, []

    # Deprioritize condiment sauces & tiny sides unless specifically requested
    wants_sauce = any(w in q for w in ["sauce", "chutney", "dip", "side", "pickle", "onion", "papad", "raita"])
    def sort_key(item):
        is_condiment = (
            not wants_sauce
            and any(k in item["name"].lower() or k in item["category"].lower() for k in ["sauce", "chutney", "condiment", "pickle", "raw onion", "side", "extra"])
        )
        # If budget is set, prefer higher-value real items within budget rather than $0.75 sauces
        price_rank = -item["effective_price"] if budget_limit else item["effective_price"]
        return (is_condiment, not item["is_today_special"], price_rank)

    matched.sort(key=sort_key)
    top_pick = matched[0]
    top_price = f"${top_pick['effective_price']:.2f}"
    
    # Natural description building
    attrs = []
    if top_pick["is_vegetarian"]:
        attrs.append("vegetarian" if not is_hindi else "शाकाहारी")
    if top_pick["is_spicy"]:
        attrs.append("spicy" if not is_hindi else "तीखा")
    if top_pick["is_today_special"]:
        attrs.append("today's special" if not is_hindi else "आज का ख़ास")

    attrs_str = ", ".join(attrs) if attrs else ("delicious" if not is_hindi else "स्वादिष्ट")

    if is_hindi:
        resp = f"बिल्कुल दोस्त! आपके लिए {top_pick['name']} ({top_price}) एक बढ़िया विकल्प है ({attrs_str})। {top_pick['description']} क्या मैं इसे आपके ऑर्डर में जोड़ दूँ?"
    elif is_rejection:
        resp = f"No worries! How about trying our {top_pick['name']} for {top_price}? It's a {attrs_str} pick. {top_pick['description']} Would you like me to add that instead?"
    else:
        resp = f"Awesome! For your table today, I'd recommend our {top_pick['name']} for {top_price}—it's a {attrs_str} favorite. {top_pick['description']} Want me to add it to your order?"

    return resp, matched[:3]


async def generate_ai_response(
    db: Session,
    restaurant_id: int,
    user_query: str,
    conversation_history: List[models.ChatMessage],
    language_code: str = "en"
) -> Tuple[str, str, List[Dict[str, Any]], str]:
    """
    Main entry point for AI recommendations:
    1. Fetches only active & available menu items for today.
    2. Primary engine: Google Gemini API.
    3. If Gemini is temporarily unavailable, falls back to the local menu reasoning engine.
    Returns: (display_text, speech_text, recommended_dishes, model_used)
    """
    available_items = get_available_menu_items(db, restaurant_id)

    # 1. Google Gemini API
    if settings.GEMINI_API_KEY:
        gemini_result = await call_gemini(
            user_query=user_query,
            available_items=available_items,
            conversation_history=conversation_history,
            language_code=language_code
        )
        if gemini_result:
            display_text, dishes = gemini_result
            model_used = f"Gemini ({settings.GEMINI_MODEL})"
            speech_text = clean_text_for_speech(display_text)
            return display_text, speech_text, dishes, model_used

    # 2. Emergency standby reasoning engine if Gemini is temporarily unreachable
    display_text, dishes = intelligent_menu_agent(
        user_query=user_query,
        available_items=available_items,
        conversation_history=conversation_history,
        language_code=language_code
    )
    model_used = f"Local Standby Engine (Gemini {settings.GEMINI_MODEL})"
    speech_text = clean_text_for_speech(display_text)
    return display_text, speech_text, dishes, model_used
