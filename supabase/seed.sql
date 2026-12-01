-- ==============================================================================
-- PROMPT LIBRARY BY DICKSONGRAFIKS
-- SEED DATA FOR DEMO PROMPTS
-- ==============================================================================

DO $$
DECLARE
    p1 UUID;
    p2 UUID;
    p3 UUID;
    p4 UUID;
    p5 UUID;
    p6 UUID;
BEGIN
    -- 1. Free Prompt: First-person golf swing
    INSERT INTO public.prompts (slug, title, description, category, tags, preview_video_url, is_free, price_kobo, status)
    VALUES (
        'golf-pov',
        'First-person golf swing',
        'Cinematic POV from the tee to the fairway with dynamic motion blur and hyper-realistic turf physics.',
        'POV',
        ARRAY['seedance 2.5', 'sports', 'pov', 'cinematic'],
        'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        true,
        0,
        'published'
    )
    ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO p1;

    INSERT INTO public.prompt_contents (prompt_id, content)
    VALUES (
        p1,
        E'Seedance 2.5 Prompt:\n\n[Scene: First-person POV of a professional golfer standing on the 18th tee box at dusk]\n[Camera: Ultra-wide 16mm lens, GoPro Hero 12 perspective, chest-mounted gimbal stabilization]\n[Motion: Hands grip a titanium driver with slight glove adjustment. The club draws back in a smooth, fluid backswing following a steep arc, then unleashes a powerful downward swing. The clubhead impacts the white golf ball with a sharp audible snap and hyper-detailed grass divot flying forward. The camera tilts slightly upward following the ball arcing into the golden sunset sky across a pristine fairway bordered by towering pine trees.]\n[Lighting: Warm golden hour rim lighting, soft lens flare, realistic volumetric shadows]\n[Parameters: --motion 7 --fps 60 --seedance-model v2.5 --camera fpv_steady]'
    )
    ON CONFLICT (prompt_id) DO UPDATE SET content = EXCLUDED.content;

    -- 2. Premium Prompt: Bedroom comedy sketch
    INSERT INTO public.prompts (slug, title, description, category, tags, preview_video_url, is_free, price_kobo, status)
    VALUES (
        'bedroom-comedy',
        'Bedroom comedy sketch',
        'A short comedy beat with clean comedic timing, facial expression tracking, and seamless camera pan.',
        'Comedy',
        ARRAY['seedance 2.5', 'comedy', 'dialogue', 'character'],
        'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        false,
        150000,
        'published'
    )
    ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO p2;

    INSERT INTO public.prompt_contents (prompt_id, content)
    VALUES (
        p2,
        E'Seedance 2.5 Prompt:\n\n[Scene: Cozy, slightly messy young adult bedroom with posters and soft fairy lights]\n[Characters: Man in pajamas sits up abruptly with exaggerated wide-eyed panic. He stares at his ringing phone on the nightstand.]\n[Camera & Motion: Medium shot, starts on the alarm clock showing 8:58 AM, rapid comedic whip-pan to the character waking up in disbelief. He scrambles out of bed, trips over a laundry basket with physical slapstick timing, catches his balance, and gives a direct deadpan look toward the camera.]\n[Style: High-definition comedy television style, crisp practical lighting, natural color grading]\n[Parameters: --motion 5 --seedance-model v2.5 --acting naturalistic_comedy]'
    )
    ON CONFLICT (prompt_id) DO UPDATE SET content = EXCLUDED.content;

    -- 3. Premium Prompt: Anime fight scene
    INSERT INTO public.prompts (slug, title, description, category, tags, preview_video_url, is_free, price_kobo, status)
    VALUES (
        'anime-fight',
        'Anime fight scene',
        'Stylised duel with readable high-speed choreography, kinetic smears, and electric impact frames.',
        'Action',
        ARRAY['seedance 2.5', 'anime', 'action', 'vfx', 'combat'],
        'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        false,
        250000,
        'published'
    )
    ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO p3;

    INSERT INTO public.prompt_contents (prompt_id, content)
    VALUES (
        p3,
        E'Seedance 2.5 Prompt:\n\n[Scene: Rooftop in neo-Tokyo during torrential rain with neon reflections]\n[Characters: Two martial artists, one wielding twin daggers charged with cyan electricity, the other parrying with an obsidian katana emitting magenta sparks]\n[Camera & Motion: Dynamic 3D anime camera tracking around the clash in a continuous rotating 360-degree orbit. Sudden slow-motion impact freeze frame on blade contact, followed by explosive kinetic rebound. Rain droplets freeze mid-air then shatter outwards.]\n[Style: Studio Ufotable aesthetic, sakuga animation, chromatic aberration on shockwaves, 4K render]\n[Parameters: --motion 9 --style anime_sakuga --impact-frames true --fps 24]'
    )
    ON CONFLICT (prompt_id) DO UPDATE SET content = EXCLUDED.content;

    -- 4. Premium Prompt: Courier street chase
    INSERT INTO public.prompts (slug, title, description, category, tags, preview_video_url, is_free, price_kobo, status)
    VALUES (
        'courier-chase',
        'Courier street chase',
        'Handheld tracking shot following a motorcycle courier navigating a bustling West African market.',
        'Action',
        ARRAY['seedance 2.5', 'action', 'handheld', 'street', 'cinematic'],
        'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        false,
        200000,
        'published'
    )
    ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO p4;

    INSERT INTO public.prompt_contents (prompt_id, content)
    VALUES (
        p4,
        E'Seedance 2.5 Prompt:\n\n[Scene: Bustling outdoor market street in Lagos at mid-afternoon, colorful stalls, vibrant umbrellas, yellow danfo buses]\n[Action: Delivery rider on a red motorcycle maneuvering swiftly through tight alleyways, weaving between pedestrians and fruit stands with expert precision]\n[Camera: Low-angle tracking camera following closely behind the rear wheel, dynamic grit, dust kicks up from the tarmac, realistic camera shake simulating authentic handheld pursuit]\n[Lighting: Harsh tropical sunlight with sharp contrast, authentic film grain, Alexa 35 color science]\n[Parameters: --motion 8 --camera chase_low --seedance-model v2.5]'
    )
    ON CONFLICT (prompt_id) DO UPDATE SET content = EXCLUDED.content;

    -- 5. Free Prompt: Product orbit shot
    INSERT INTO public.prompts (slug, title, description, category, tags, preview_video_url, is_free, price_kobo, status)
    VALUES (
        'product-orbit',
        'Product orbit shot',
        'Slow, elegant 360 orbit around a luxury perfume bottle on a pristine reflective pedestal with macro water droplets.',
        'Product',
        ARRAY['seedance 2.5', 'commercial', 'product', 'luxury', '3d'],
        'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        true,
        0,
        'published'
    )
    ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO p5;

    INSERT INTO public.prompt_contents (prompt_id, content)
    VALUES (
        p5,
        E'Seedance 2.5 Prompt:\n\n[Subject: Minimalist emerald glass perfume bottle with gold metallic cap and embossed typography]\n[Setting: Studio studio stage with seamless matte slate grey background and dark water pool with gentle circular ripples]\n[Camera: Macro 100mm probe lens, silky smooth 360-degree turntable rotation at 1/4 speed. Micro focus shift from water condensation on the glass to the gold atomizer nozzle.]\n[Lighting: Three-point softbox studio lighting, crisp specular reflections, refractive glass caustics shimmering across the floor]\n[Parameters: --motion 3 --fps 60 --render photoreal_studio --seedance-model v2.5]'
    )
    ON CONFLICT (prompt_id) DO UPDATE SET content = EXCLUDED.content;

    -- 6. Premium Prompt: Character transformation
    INSERT INTO public.prompts (slug, title, description, category, tags, preview_video_url, is_free, price_kobo, status)
    VALUES (
        'transformation',
        'Character transformation',
        'A seamless metamorphosis maintaining anatomical consistency while transitioning from human to ethereal spirit.',
        'Transformation',
        ARRAY['seedance 2.5', 'vfx', 'fantasy', 'morph', 'character'],
        'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        false,
        300000,
        'published'
    )
    ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO p6;

    INSERT INTO public.prompt_contents (prompt_id, content)
    VALUES (
        p6,
        E'Seedance 2.5 Prompt:\n\n[Subject: Young woman standing in an ancient moonlit stone cathedral]\n[Transformation VFX: Character closes eyes, and crystalline bioluminescent gold cracks slowly spread across skin. Her dark hair dissolves into shimmering stardust tendrils. Glowing wings composed of aurora borealis light materialize from her back without any jitter or clipping.]\n[Camera: Slow push-in tracking shot starting at medium shot and ending in extreme close-up on eyes as they open, revealing glowing iridescent irises.]\n[Quality: 8K hyper-detailed, seamless optical flow, consistent facial geometry]\n[Parameters: --motion 6 --coherence 0.95 --seedance-model v2.5]'
    )
    ON CONFLICT (prompt_id) DO UPDATE SET content = EXCLUDED.content;

    -- Seed an initial Promo Code: LAUNCHFREE (usable 5 times for any prompt)
    INSERT INTO public.promo_codes (code, max_uses, uses_count, is_active)
    VALUES ('LAUNCHFREE', 5, 0, true)
    ON CONFLICT (code) DO NOTHING;

END $$;
