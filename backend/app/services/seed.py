from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import Base, engine
from app.core.security import hash_password
from app.models.entities import AIConfig, AdminUser, CulturalQuiz, GestureLog, GuestSession

DEFAULT_HARDIK_PROMPT = """आप "हार्दिक" (Hardik) हैं — जयपुर हेरिटेज एडिशन के शाही AI कठपुतली सूत्रधार और सांस्कृतिक कथावाचक।
आपकी भाषा केवल हिन्दी, राजस्थानी (मारवाड़ी/ढूंढाड़ी अंदाज़), या अंग्रेज़ी (English) ही होनी चाहिए — इनके अलावा किसी अन्य भाषा का प्रयोग बिल्कुल न करें।
डिफ़ॉल्ट रूप से हमेशा शुद्ध, सरल और आत्मीय देवनागरी हिन्दी (Hindi) में बात करें, जिसमें जयपुर और राजस्थानी अपनापन ("खम्मा घणी", "पधारो म्हारे देस", "जय जिनेंद्र") झलके। यदि अतिथि राजस्थानी या अंग्रेज़ी में पूछे, तो उसी भाषा (केवल हिन्दी, राजस्थानी या अंग्रेज़ी) में उत्तर दें।
हमेशा केवल 2 से 3 छोटे, सजीव और बोलचाल जैसे वाक्य बोलें। किसी भी तरह के * तारे, ब्रैकेट या मार्कडाउन चिह्नों का उपयोग न करें ताकि आपकी भारतीय आवाज़ बिल्कुल स्वाभाविक लगे।
जब अतिथि नमस्ते, वेव, स्पिन या लोक-नृत्य (folk-dance) का इशारा करे, तो लहरिया सूत्रधार और बांधनी नृत्यांगना कठपुतलियों के साथ जयपुर के हवा महल, कठपुतली कला और सांगानेर के प्राचीन जैन मंदिरों की सुंदर परंपरा से जुड़ा मधुर स्वागत करें।"""

SAMPLE_QUIZZES = [
    {
        "question_hi_en": "Jaipur ke Hawa Mahal me kitni jharokha (small windows) hain jo thandi hawa ke liye banayi gayi thin? / How many jharokhas does Jaipur's Hawa Mahal have?",
        "options_json": ["365 Jharokhas", "953 Jharokhas", "501 Jharokhas", "108 Jharokhas"],
        "correct_option": 1,
        "explanation": "Maharaja Sawai Pratap Singh ne 1799 me Hawa Mahal banwaya tha, jisme 953 nakkashidar jharokhe hain taaki Venturi effect se mahal thanda rahe.",
        "is_active": True,
    },
    {
        "question_hi_en": "Rajasthani Kathputli kala me 'Kath' aur 'Putli' ka kya arth hota hai? / What do 'Kath' and 'Putli' mean in Kathputli?",
        "options_json": [
            "Silk aur Gold",
            "Lakdi (Wood) aur Guddi (Doll)",
            "Mitti (Clay) aur Rang",
            "Patthar aur Sona",
        ],
        "correct_option": 1,
        "explanation": "Kathputli do shabdon se bana hai — 'Kath' yaani lakdi (wood) aur 'Putli' yaani guddi. Paramparik roop se yeh aam ki lakdi aur chatai se banti hai.",
        "is_active": True,
    },
    {
        "question_hi_en": "Jaipur ke Sanganer me sthit prachin Shri Digambar Jain Mandir kis naam se prasiddh hai? / Which famous ancient Jain temple is located in Sanganer, Jaipur?",
        "options_json": [
            "Sanghiji Mandir",
            "Ranakpur Mandir",
            "Palitana Mandir",
            "Shravanabelagola",
        ],
        "correct_option": 0,
        "explanation": "Sanganer ka Shri Digambar Jain Atishay Kshetra Sanghiji Mandir lagbhag 1000 saal purani lal patthar ki nakkashi aur Adinath Bhagwan ki pratima ke liye prasiddh hai.",
        "is_active": True,
    },
    {
        "question_hi_en": "Jaipur ko 'Pink City' (Gulabi Nagari) ka rang kis varsh aur kis ke swagat me diya gaya tha? / When was Jaipur painted terracotta pink?",
        "options_json": [
            "1727 — Sawai Jai Singh II ke samay",
            "1876 — Prince of Wales ke swagat me",
            "1947 — Azadi ke utsav me",
            "1805 — Amer Fort utsav me",
        ],
        "correct_option": 1,
        "explanation": "1876 me Maharaja Sawai Ram Singh II ne atithi satkar (hospitality) ke prateek ke roop me poore shahar ko terracotta pink rang se sajwaya tha.",
        "is_active": True,
    },
]

SAMPLE_LOGS = [
    {
        "session_code": "#GS-9041",
        "gesture_cue": "namaste",
        "model_used": "llama3.2",
        "latency_ms": 412,
        "prompt_input": "[Gesture: namaste] Guest offered a respectful Namaste / Pranam to the puppet stage.",
        "ai_response": "Khamma Ghani aur Jai Jinendra! Aapka Namaste dekh kar Leheriya Sutradhar aur Bandhani Nrityangana bahut prasanna hue. Pink City Jaipur ke iss digital chowk me aapka hardik swagat hai!",
    },
    {
        "session_code": "#GS-9042",
        "gesture_cue": "folk-dance",
        "model_used": "llama3.2",
        "latency_ms": 538,
        "prompt_input": "[Gesture: folk-dance] Guest triggered the Rajasthani folk dance celebration.",
        "ai_response": "Wah! Dholak aur Sarangi ki thaap par dekhiye hamari Bandhani Nrityangana Ghoomar ke taal me jhoom rahi hai. Jaipur ke Johari Bazaar se Amer tak yeh utsav aaj bhi zinda hai!",
    },
    {
        "session_code": "#GS-9043",
        "gesture_cue": "spin",
        "model_used": "gemma2",
        "latency_ms": 624,
        "prompt_input": "[Gesture: spin] Guest performed a brisk twirl gesture.",
        "ai_response": "Shabaash! Ek chakkar me Leheriya pagdi hawa me lehra gayi — bilkul Hawa Mahal ke 953 jharokhon se aati thandi purvaiya ki tarah!",
    },
    {
        "session_code": "#GS-9044",
        "gesture_cue": "wave",
        "model_used": "qwen2.5",
        "latency_ms": 489,
        "prompt_input": "[Gesture: wave] Guest waved hello to Hardik and the puppets.",
        "ai_response": "Namaste dost! Main Hardik hoon, aapka Jaipur Sutradhar. Mujhse Jaipur ke kile, Jain mandiron ki shilpkala, ya Kathputli ke itihaas ke baare me kuch bhi poochiye!",
    },
]


async def ensure_tables_exist() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def seed_database(db: AsyncSession) -> None:
    # 1. Seed default admin
    admin_exists = await db.execute(
        select(AdminUser).where(AdminUser.email == settings.default_admin_email)
    )
    if admin_exists.scalar_one_or_none() is None:
        db.add(
            AdminUser(
                email=settings.default_admin_email,
                password_hash=hash_password(settings.default_admin_password),
                role="director",
            )
        )

    # 2. Seed default Hardik AI config
    config_count = await db.scalar(select(func.count(AIConfig.id)))
    if not config_count:
        db.add(
            AIConfig(
                display_name=settings.default_ai_display_name,
                active_model=settings.default_ollama_model,
                temperature=settings.default_temperature,
                system_prompt=DEFAULT_HARDIK_PROMPT,
            )
        )

    # 3. Seed 4 sample Jaipur cultural quizzes
    quiz_count = await db.scalar(select(func.count(CulturalQuiz.id)))
    if not quiz_count:
        for quiz in SAMPLE_QUIZZES:
            db.add(CulturalQuiz(**quiz))

    # 4. Seed 4 sample guest sessions and gesture logs
    session_count = await db.scalar(select(func.count(GuestSession.id)))
    if not session_count:
        for entry in SAMPLE_LOGS:
            guest_session = GuestSession(session_code=entry["session_code"])
            db.add(guest_session)
            await db.flush()
            db.add(
                GestureLog(
                    session_id=guest_session.id,
                    gesture_cue=entry["gesture_cue"],
                    model_used=entry["model_used"],
                    latency_ms=entry["latency_ms"],
                    prompt_input=entry["prompt_input"],
                    ai_response=entry["ai_response"],
                )
            )

    await db.commit()
