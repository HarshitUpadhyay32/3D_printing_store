-- seed.sql for THE 3D LAB ("Where Imagination Takes Shape.")
-- Idempotent seed data: 3 categories, 12 products with variants and accent themes, and 1 starter coupon.
-- Money is stored strictly in integer paise.

-- =============================================================================
-- 1. Categories (3)
-- =============================================================================
insert into public.categories (name, slug, description, image_url, sort_order, is_active)
values
  (
    'Desk & Workspace',
    'desk-workspace',
    'Charging docks, controller stands, keycap trays, and tactile desk companions.',
    '/images/categories/desk-workspace.webp',
    1,
    true
  ),
  (
    'Home & Planters',
    'home-planters',
    'Sculptural planters, lithophane lamps, and modular shelf organizers.',
    '/images/categories/home-planters.webp',
    2,
    true
  ),
  (
    'Collectibles & Gifts',
    'collectibles-gifts',
    'Articulated flexi creatures, resin figurines, and pocket-sized clickers.',
    '/images/categories/collectibles-gifts.webp',
    3,
    true
  )
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      image_url = excluded.image_url,
      sort_order = excluded.sort_order,
      is_active = excluded.is_active;

-- =============================================================================
-- 2. Products (12 realistic 3D-printed products, each with hero_theme colors)
-- =============================================================================
with cat as (
  select slug, id from public.categories
)
insert into public.products (
  category_id,
  name,
  slug,
  description,
  price_paise,
  compare_at_price_paise,
  stock,
  sku,
  material,
  dimensions_mm,
  weight_grams,
  images,
  hero_image_url,
  hero_theme,
  is_featured,
  is_hero,
  is_active
)
values
  (
    (select id from cat where slug = 'collectibles-gifts'),
    'AstroBot Articulated Buddy',
    'astrobot-desk-buddy',
    'Print-in-place articulated desk astronaut with posable limbs, visor inlay, and playful shelf presence. Printed in high-density matte PLA.',
    129900,
    159900,
    28,
    '3DL-HERO-001',
    'PLA',
    '{"x": 92, "y": 84, "z": 138}'::jsonb,
    185,
    array['/images/products/astrobot-desk-buddy-1.webp', '/images/products/astrobot-desk-buddy-2.webp'],
    '/images/products/astrobot-desk-buddy-hero.webp',
    '{"c": "#ff5a1f", "bg": "#faf5ef", "c2": "#ffd9c9"}'::jsonb,
    true,
    true,
    true
  ),
  (
    (select id from cat where slug = 'desk-workspace'),
    'HexGrid MagSafe & Cable Dock',
    'hex-cable-dock',
    'Weighted geometric phone dock with hidden cable routing channel and non-slip base recess for clean desk setups.',
    89900,
    109900,
    35,
    '3DL-DESK-002',
    'PETG',
    '{"x": 98, "y": 96, "z": 118}'::jsonb,
    210,
    array['/images/products/hex-cable-dock-1.webp', '/images/products/hex-cable-dock-2.webp'],
    '/images/products/hex-cable-dock-hero.webp',
    '{"c": "#2563eb", "bg": "#f3f7ff", "c2": "#dbeafe"}'::jsonb,
    true,
    false,
    true
  ),
  (
    (select id from cat where slug = 'desk-workspace'),
    'Topo Dual Controller Stand',
    'topo-controller-stand',
    'Topographic contour tower holding two PS5/Xbox controllers or a headset and gamepad without tipping.',
    114900,
    139900,
    20,
    '3DL-DESK-003',
    'PLA',
    '{"x": 140, "y": 115, "z": 210}'::jsonb,
    320,
    array['/images/products/topo-controller-stand-1.webp', '/images/products/topo-controller-stand-2.webp'],
    '/images/products/topo-controller-stand-hero.webp',
    '{"c": "#0f766e", "bg": "#f0fbf9", "c2": "#ccfbf1"}'::jsonb,
    true,
    false,
    true
  ),
  (
    (select id from cat where slug = 'desk-workspace'),
    'ClickLab 12-Slot Keycap Tray',
    'mechanical-keycap-tray',
    'Display and store 12 artisan Cherry/SA profile keycaps on genuine MX-cross stems with angled viewing tilt.',
    64900,
    79900,
    42,
    '3DL-DESK-004',
    'PLA',
    '{"x": 132, "y": 95, "z": 36}'::jsonb,
    130,
    array['/images/products/mechanical-keycap-tray-1.webp'],
    null,
    '{"c": "#7c3aed", "bg": "#f7f3ff", "c2": "#ede9fe"}'::jsonb,
    false,
    false,
    true
  ),
  (
    (select id from cat where slug = 'desk-workspace'),
    'Voronoi Sculptural Pen Caddy',
    'voronoi-pen-caddy',
    'Organic open-cell Voronoi pen and stylus cup printed with crisp overhangs and zero stringing.',
    59900,
    74900,
    30,
    '3DL-DESK-005',
    'PLA',
    '{"x": 86, "y": 86, "z": 110}'::jsonb,
    115,
    array['/images/products/voronoi-pen-caddy-1.webp'],
    null,
    '{"c": "#e11d48", "bg": "#fff3f6", "c2": "#ffe4e6"}'::jsonb,
    false,
    false,
    true
  ),
  (
    (select id from cat where slug = 'home-planters'),
    'WaveRib Geometric Planter',
    'ribbed-kokedama-planter',
    'Self-draining succulent and desk plant pot with matching snap-fit drip saucer printed in weather-resistant PETG.',
    79900,
    99900,
    24,
    '3DL-HOME-006',
    'PETG',
    '{"x": 135, "y": 135, "z": 122}'::jsonb,
    260,
    array['/images/products/ribbed-kokedama-planter-1.webp', '/images/products/ribbed-kokedama-planter-2.webp'],
    '/images/products/ribbed-kokedama-planter-hero.webp',
    '{"c": "#16a34a", "bg": "#f2fbf4", "c2": "#dcfce7"}'::jsonb,
    true,
    false,
    true
  ),
  (
    (select id from cat where slug = 'home-planters'),
    'Spiral Glow Lithophane Lamp',
    'spiral-lithophane-lamp',
    'Warm-white ambient spiral shade with USB-C LED puck included. Soft diffused glow engineered at 0.12mm layer height.',
    169900,
    199900,
    14,
    '3DL-HOME-007',
    'PLA',
    '{"x": 145, "y": 145, "z": 195}'::jsonb,
    340,
    array['/images/products/spiral-lithophane-lamp-1.webp', '/images/products/spiral-lithophane-lamp-2.webp'],
    '/images/products/spiral-lithophane-lamp-hero.webp',
    '{"c": "#d97706", "bg": "#fff9ef", "c2": "#fef3c7"}'::jsonb,
    true,
    false,
    true
  ),
  (
    (select id from cat where slug = 'home-planters'),
    'CounterNest Modular Shelf Riser',
    'modular-spice-riser',
    'Interlocking tiered organizer built from tough PETG for mugs, skincare bottles, or kitchen jars.',
    94900,
    114900,
    18,
    '3DL-HOME-008',
    'PETG',
    '{"x": 220, "y": 140, "z": 95}'::jsonb,
    295,
    array['/images/products/modular-spice-riser-1.webp'],
    null,
    '{"c": "#0891b2", "bg": "#f0fbfe", "c2": "#cffafe"}'::jsonb,
    false,
    false,
    true
  ),
  (
    (select id from cat where slug = 'home-planters'),
    'Honeycomb Kulhad Coaster Set',
    'chai-coaster-set',
    'Set of 4 heat-tolerant PETG coasters with a snug geometric holder tray made for hot chai cups.',
    49900,
    64900,
    40,
    '3DL-HOME-009',
    'PETG',
    '{"x": 102, "y": 102, "z": 42}'::jsonb,
    160,
    array['/images/products/chai-coaster-set-1.webp'],
    null,
    '{"c": "#b45309", "bg": "#fdf7f0", "c2": "#fde68a"}'::jsonb,
    false,
    false,
    true
  ),
  (
    (select id from cat where slug = 'collectibles-gifts'),
    'Mecha Wyvern Articulated Dragon',
    'mecha-dragon-flexi',
    '36-segment articulated crystal dragon with metallic silk finish that coils smoothly across monitors and shelves.',
    149900,
    179900,
    16,
    '3DL-GIFT-010',
    'PLA',
    '{"x": 460, "y": 65, "z": 48}'::jsonb,
    225,
    array['/images/products/mecha-dragon-flexi-1.webp', '/images/products/mecha-dragon-flexi-2.webp'],
    '/images/products/mecha-dragon-flexi-hero.webp',
    '{"c": "#9333ea", "bg": "#faf3ff", "c2": "#f3e8ff"}'::jsonb,
    true,
    false,
    true
  ),
  (
    (select id from cat where slug = 'collectibles-gifts'),
    'PixelPad Tactile Clicker Keychain',
    'retro-arcade-keychain',
    'Pocket-sized 4-key mechanical switch fidget keychain with crisp clicky switches and braided lanyard loop.',
    34900,
    44900,
    60,
    '3DL-GIFT-011',
    'PLA',
    '{"x": 42, "y": 42, "z": 24}'::jsonb,
    45,
    array['/images/products/retro-arcade-keychain-1.webp'],
    null,
    '{"c": "#dc2626", "bg": "#fff4f4", "c2": "#fee2e2"}'::jsonb,
    false,
    false,
    true
  ),
  (
    (select id from cat where slug = 'collectibles-gifts'),
    'Resin Forge Miniature Bust',
    'mini-diorama-knight',
    '8K MSLA photopolymer resin miniature bust, UV-cured and hand-sanded with ultra-crisp 0.03mm surface detail.',
    219900,
    259900,
    10,
    '3DL-GIFT-012',
    'Resin',
    '{"x": 85, "y": 82, "z": 150}'::jsonb,
    240,
    array['/images/products/mini-diorama-knight-1.webp'],
    null,
    '{"c": "#4f46e5", "bg": "#f3f4ff", "c2": "#e0e7ff"}'::jsonb,
    false,
    false,
    true
  )
on conflict (slug) do update
  set category_id = excluded.category_id,
      name = excluded.name,
      description = excluded.description,
      price_paise = excluded.price_paise,
      compare_at_price_paise = excluded.compare_at_price_paise,
      stock = excluded.stock,
      material = excluded.material,
      dimensions_mm = excluded.dimensions_mm,
      weight_grams = excluded.weight_grams,
      images = excluded.images,
      hero_image_url = excluded.hero_image_url,
      hero_theme = excluded.hero_theme,
      is_featured = excluded.is_featured,
      is_hero = excluded.is_hero,
      is_active = excluded.is_active;

-- =============================================================================
-- 3. Variants (2-3 options per product)
-- =============================================================================
with p as (
  select slug, id from public.products
)
insert into public.variants (
  product_id,
  name,
  color,
  material,
  size,
  sku,
  price_paise,
  stock,
  weight_grams,
  is_active
)
values
  -- 1. AstroBot
  ((select id from p where slug = 'astrobot-desk-buddy'), 'Solar Orange · Standard', '#ff5a1f', 'PLA', '14 cm', '3DL-HERO-001-ORG', 129900, 14, 185, true),
  ((select id from p where slug = 'astrobot-desk-buddy'), 'Lunar Chalk · Standard', '#e7e2da', 'PLA', '14 cm', '3DL-HERO-001-WHT', 129900, 9, 185, true),
  ((select id from p where slug = 'astrobot-desk-buddy'), 'Midnight Carbon · XL', '#17110e', 'PETG', '19 cm', '3DL-HERO-001-BLK-XL', 169900, 5, 290, true),

  -- 2. HexGrid Dock
  ((select id from p where slug = 'hex-cable-dock'), 'Cobalt Blue · PETG', '#2563eb', 'PETG', 'Standard', '3DL-DESK-002-BLU', 89900, 18, 210, true),
  ((select id from p where slug = 'hex-cable-dock'), 'Matte Graphite · PETG', '#2d2926', 'PETG', 'Standard', '3DL-DESK-002-GRP', 89900, 17, 210, true),

  -- 3. Topo Stand
  ((select id from p where slug = 'topo-controller-stand'), 'Teal Ridge · Dual', '#0f766e', 'PLA', 'Dual', '3DL-DESK-003-TEL', 114900, 10, 320, true),
  ((select id from p where slug = 'topo-controller-stand'), 'Obsidian Matte · Dual', '#1c1917', 'PLA', 'Dual', '3DL-DESK-003-OBS', 114900, 10, 320, true),

  -- 4. Keycap Tray
  ((select id from p where slug = 'mechanical-keycap-tray'), 'Electric Violet · 12-Slot', '#7c3aed', 'PLA', '12-Slot', '3DL-DESK-004-VIO', 64900, 22, 130, true),
  ((select id from p where slug = 'mechanical-keycap-tray'), 'Warm Cream · 12-Slot', '#f2e8dc', 'PLA', '12-Slot', '3DL-DESK-004-CRM', 64900, 20, 130, true),

  -- 5. Voronoi Pen Caddy
  ((select id from p where slug = 'voronoi-pen-caddy'), 'Crimson Coral · Standard', '#e11d48', 'PLA', 'Standard', '3DL-DESK-005-CRL', 59900, 15, 115, true),
  ((select id from p where slug = 'voronoi-pen-caddy'), 'Charcoal Ink · Standard', '#17110e', 'PLA', 'Standard', '3DL-DESK-005-INK', 59900, 15, 115, true),

  -- 6. WaveRib Planter
  ((select id from p where slug = 'ribbed-kokedama-planter'), 'Forest Moss · Medium', '#16a34a', 'PETG', '13.5 cm', '3DL-HOME-006-MOS', 79900, 14, 260, true),
  ((select id from p where slug = 'ribbed-kokedama-planter'), 'Terracotta Clay · Medium', '#c2410c', 'PETG', '13.5 cm', '3DL-HOME-006-TER', 79900, 10, 260, true),

  -- 7. Spiral Lithophane Lamp
  ((select id from p where slug = 'spiral-lithophane-lamp'), 'Warm Ivory · USB-C', '#f5ebd8', 'PLA', '19.5 cm', '3DL-HOME-007-IVR', 169900, 8, 340, true),
  ((select id from p where slug = 'spiral-lithophane-lamp'), 'Amber Glow · USB-C', '#d97706', 'PLA', '19.5 cm', '3DL-HOME-007-AMB', 179900, 6, 340, true),

  -- 8. CounterNest Riser
  ((select id from p where slug = 'modular-spice-riser'), 'Glacier Cyan · 2-Tier', '#0891b2', 'PETG', '22 cm', '3DL-HOME-008-CYN', 94900, 9, 295, true),
  ((select id from p where slug = 'modular-spice-riser'), 'Sandstone · 2-Tier', '#d6ccc2', 'PETG', '22 cm', '3DL-HOME-008-SND', 94900, 9, 295, true),

  -- 9. Chai Coaster Set
  ((select id from p where slug = 'chai-coaster-set'), 'Spiced Amber · Set of 4', '#b45309', 'PETG', '4-Pack', '3DL-HOME-009-AMB', 49900, 22, 160, true),
  ((select id from p where slug = 'chai-coaster-set'), 'Espresso Matte · Set of 4', '#292524', 'PETG', '4-Pack', '3DL-HOME-009-ESP', 49900, 18, 160, true),

  -- 10. Mecha Wyvern
  ((select id from p where slug = 'mecha-dragon-flexi'), 'Nebula Purple Silk · 46 cm', '#9333ea', 'PLA', '46 cm', '3DL-GIFT-010-PRP', 149900, 10, 225, true),
  ((select id from p where slug = 'mecha-dragon-flexi'), 'Molten Copper Silk · 46 cm', '#ea580c', 'PLA', '46 cm', '3DL-GIFT-010-CPR', 149900, 6, 225, true),

  -- 11. PixelPad Clicker
  ((select id from p where slug = 'retro-arcade-keychain'), 'Arcade Red · Clicky Blue', '#dc2626', 'PLA', 'Mini', '3DL-GIFT-011-RED', 34900, 35, 45, true),
  ((select id from p where slug = 'retro-arcade-keychain'), 'Tangerine Pop · Clicky Blue', '#ff5a1f', 'PLA', 'Mini', '3DL-GIFT-011-ORG', 34900, 25, 45, true),

  -- 12. Resin Forge Bust
  ((select id from p where slug = 'mini-diorama-knight'), 'Primer Grey · 8K Resin', '#6b7280', 'Resin', '15 cm', '3DL-GIFT-012-GRY', 219900, 6, 240, true),
  ((select id from p where slug = 'mini-diorama-knight'), 'Obsidian Matte · 8K Resin', '#1f2937', 'Resin', '15 cm', '3DL-GIFT-012-BLK', 229900, 4, 240, true)
on conflict (sku) do update
  set name = excluded.name,
      color = excluded.color,
      material = excluded.material,
      size = excluded.size,
      price_paise = excluded.price_paise,
      stock = excluded.stock,
      weight_grams = excluded.weight_grams,
      is_active = excluded.is_active;

-- =============================================================================
-- 4. Starter Coupon
-- =============================================================================
insert into public.coupons (
  code,
  discount_type,
  discount_value,
  min_order_paise,
  max_discount_paise,
  usage_limit,
  is_active
)
values (
  'WELCOME10',
  'percentage',
  10,
  79900,
  30000,
  500,
  true
)
on conflict (code) do update
  set discount_type = excluded.discount_type,
      discount_value = excluded.discount_value,
      min_order_paise = excluded.min_order_paise,
      max_discount_paise = excluded.max_discount_paise,
      usage_limit = excluded.usage_limit,
      is_active = excluded.is_active;
