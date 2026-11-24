// Grocery aisles, in the order you'd usually walk through a store.
// An item is matched against these phrases; the longest phrase wins,
// so "peanut butter" lands in Condiments, not Dairy.
(function (root) {
  const CATEGORIES = [
    { id: 'produce', name: 'Produce', emoji: '🥕', color: '#6f9a4a', words: `
      apple, banana, orange, lemon, lime, grape, strawberry, blueberry, raspberry, blackberry, berries, cherry,
      peach, pear, plum, mango, pineapple, watermelon, cantaloupe, melon, honeydew, kiwi, avocado, tomato,
      cherry tomato, grape tomato, potato, sweet potato, yam, onion, red onion, yellow onion, green onion, scallion,
      shallot, garlic, ginger, carrot, baby carrot, celery, cucumber, lettuce, romaine, iceberg, spinach, kale,
      arugula, cabbage, broccoli, cauliflower, zucchini, squash, butternut squash, pepper, bell pepper,
      jalapeno, poblano, mushroom, corn on the cob, asparagus, green bean, brussels sprout, beet, radish,
      eggplant, leek, cilantro, parsley, basil, mint, dill, rosemary, thyme, fresh herbs, salad, salad mix,
      spring mix, bok choy, sprouts, fruit, veggies, vegetables, produce, pomegranate, grapefruit, clementine,
      cuties, nectarine, fig, apricot, microgreens, jicama, okra, artichoke, fennel, snap peas, snow peas, chives
    ` },
    { id: 'bakery', name: 'Bakery', emoji: '🥖', color: '#b9783e', words: `
      bread, loaf, baguette, bagel, croissant, muffin, roll, dinner roll, bun, hamburger bun, hot dog bun,
      tortilla, pita, naan, english muffin, sourdough, brioche, cake, birthday cake, cupcake, donut, doughnut,
      pie, flatbread, ciabatta, rye bread, wheat bread, white bread, wrap, cinnamon roll, scone
    ` },
    { id: 'deli', name: 'Deli', emoji: '🥪', color: '#c99434', words: `
      deli, deli turkey, sliced turkey, ham, sliced ham, salami, pepperoni, prosciutto, roast beef, deli meat,
      lunch meat, lunchmeat, rotisserie chicken, hummus, deli cheese, sliced cheese, pastrami, bologna,
      potato salad, pasta salad, chicken salad, egg salad
    ` },
    { id: 'meat', name: 'Meat & Seafood', emoji: '🥩', color: '#c8553d', words: `
      chicken, chicken breast, chicken thigh, chicken wing, chicken tender, drumstick, whole chicken,
      ground beef, beef, steak, ribeye, sirloin, brisket, roast, pot roast, pork, pork chop, pork loin,
      pork tenderloin, pork shoulder, bacon, sausage, italian sausage, breakfast sausage, ground turkey, turkey,
      lamb, veal, rib, short rib, hot dog, bratwurst, brat, chorizo, meatball, fish, salmon, tuna steak, cod,
      tilapia, halibut, mahi mahi, shrimp, prawn, scallop, crab, lobster, mussel, clam, seafood, ground pork,
      ground chicken, ground lamb, filet mignon, tri tip, flank steak, skirt steak, stew meat, carne asada
    ` },
    { id: 'dairy', name: 'Dairy & Eggs', emoji: '🥚', color: '#d9b44a', words: `
      milk, whole milk, skim milk, 2% milk, chocolate milk, oat milk, almond milk, soy milk, half and half,
      cream, heavy cream, whipping cream, sour cream, butter, unsalted butter, salted butter, margarine, egg,
      cheese, cheddar, mozzarella, parmesan, feta, goat cheese, swiss, provolone, brie, gouda, cream cheese,
      cottage cheese, ricotta, shredded cheese, string cheese, yogurt, greek yogurt, kefir, creamer,
      coffee creamer, whipped cream, cool whip, buttermilk, ghee, egg whites, pudding
    ` },
    { id: 'frozen', name: 'Frozen', emoji: '🧊', color: '#5f9cbf', words: `
      frozen, ice cream, gelato, popsicle, ice pop, frozen pizza, frozen vegetables, frozen fruit,
      tater tots, fries, french fries, waffles, frozen waffles, ice, bag of ice, frozen dinner, frozen meal,
      pot pie, dumpling, potsticker, sorbet, ice cream sandwich, hash browns, chicken nuggets, nuggets, eggo
    ` },
    { id: 'canned', name: 'Canned & Jarred', emoji: '🥫', color: '#b5654a', words: `
      canned, soup, broth, stock, chicken broth, beef broth, vegetable broth, chicken stock, bone broth,
      beans, black beans, kidney beans, pinto beans, cannellini beans, chickpeas, garbanzo beans, refried beans,
      baked beans, canned tomatoes, diced tomatoes, crushed tomatoes, tomato paste, tomato sauce,
      canned corn, tuna, canned tuna, canned chicken, coconut milk, pumpkin puree, pasta sauce, marinara,
      salsa, pickles, applesauce, canned fruit, olives, artichoke hearts, chili, green chiles, enchilada sauce
    ` },
    { id: 'dry', name: 'Pasta, Rice & Grains', emoji: '🍝', color: '#c99a45', words: `
      pasta, spaghetti, penne, macaroni, mac and cheese, noodles, egg noodles, ramen, lasagna, lasagna noodles,
      fettuccine, linguine, rigatoni, orzo, rice, white rice, brown rice, jasmine rice, basmati rice, quinoa,
      couscous, farro, barley, lentils, oats, rolled oats, dried beans, bread crumbs, breadcrumbs, panko,
      stuffing, rice noodles, tortellini, ravioli, gnocchi
    ` },
    { id: 'baking', name: 'Baking, Oils & Spices', emoji: '🧂', color: '#a98467', words: `
      flour, sugar, brown sugar, powdered sugar, baking soda, baking powder, yeast, vanilla, vanilla extract,
      chocolate chips, cocoa, cocoa powder, cornstarch, salt, kosher salt, sea salt, black pepper, peppercorns,
      spices, cinnamon, cumin, paprika, smoked paprika, chili powder, oregano, garlic powder, onion powder,
      nutmeg, cake mix, brownie mix, frosting, sprinkles, oil, olive oil, vegetable oil, canola oil,
      avocado oil, coconut oil, cooking spray, shortening, bay leaves, red pepper flakes, italian seasoning,
      taco seasoning, seasoning, molasses, turmeric, curry powder, pie crust, evaporated milk, condensed milk
    ` },
    { id: 'breakfast', name: 'Breakfast & Cereal', emoji: '🥣', color: '#d6984a', words: `
      cereal, granola, oatmeal, instant oatmeal, pancake mix, waffle mix, pop tarts, granola bars,
      breakfast bars, cream of wheat, grits, cheerios
    ` },
    { id: 'condiments', name: 'Condiments & Spreads', emoji: '🍯', color: '#d99a2b', words: `
      ketchup, mustard, dijon, mayo, mayonnaise, relish, hot sauce, sriracha, soy sauce, bbq sauce,
      barbecue sauce, ranch, ranch dressing, salad dressing, dressing, vinegar, balsamic, balsamic vinegar,
      apple cider vinegar, honey, jam, jelly, preserves, peanut butter, almond butter, nutella, teriyaki,
      worcestershire, pesto, syrup, maple syrup, hoisin, fish sauce, tahini, sesame oil, buffalo sauce
    ` },
    { id: 'snacks', name: 'Snacks & Sweets', emoji: '🍿', color: '#d07f52', words: `
      chips, potato chips, tortilla chips, crackers, pretzels, popcorn, nuts, almonds, cashews, peanuts,
      pistachios, walnuts, pecans, trail mix, cookies, oreos, candy, chocolate, chocolate bar, gummies,
      gummy bears, fruit snacks, goldfish, cheez its, rice cakes, jerky, beef jerky, dried fruit, raisins,
      snacks, protein bars, graham crackers, marshmallows
    ` },
    { id: 'drinks', name: 'Beverages', emoji: '🧃', color: '#b86f97', words: `
      water, sparkling water, seltzer, la croix, soda, pop, coke, diet coke, sprite, juice, orange juice,
      apple juice, oj, lemonade, coffee, coffee beans, ground coffee, k cups, tea, tea bags, green tea, kombucha,
      beer, wine, red wine, white wine, sports drink, gatorade, energy drink, coconut water, iced tea
    ` },
    { id: 'household', name: 'Household', emoji: '🧻', color: '#7f9152', words: `
      paper towels, toilet paper, tp, tissues, kleenex, napkins, trash bags, garbage bags, ziploc, ziploc bags,
      sandwich bags, plastic wrap, aluminum foil, foil, parchment paper, dish soap, dishwasher pods,
      detergent, laundry detergent, dryer sheets, fabric softener, bleach, cleaner, all purpose cleaner,
      windex, lysol, clorox wipes, sponges, batteries, light bulbs, lightbulbs, paper plates, plastic cups,
      straws, candles, cat litter, litter, dog food, cat food, pet food, dog treats, cat treats
    ` },
    { id: 'personal', name: 'Personal Care', emoji: '🧴', color: '#8f7fb0', words: `
      shampoo, conditioner, body wash, soap, bar soap, hand soap, toothpaste, toothbrush, floss, mouthwash,
      deodorant, razors, shaving cream, lotion, sunscreen, tampons, pads, cotton balls, q tips, qtips,
      band aids, bandaids, vitamins, medicine, ibuprofen, tylenol, advil, allergy medicine, lip balm,
      chapstick, face wash, makeup, contact solution, dry shampoo, hair ties
    ` },
    { id: 'other', name: 'Everything Else', emoji: '🧺', color: '#9b8f80', words: '' },
  ];

  // Words that describe an amount or package, not the item itself.
  const DESCRIPTORS = new Set(('organic fresh large small big medium bag bags box boxes pack packs package ' +
    'bottle bottles jar jars can cans dozen lb lbs pound pounds oz ounce ounces gallon gallons ' +
    'of a an some more extra few couple bunch bunches head heads container containers carton cartons ' +
    'x ct pk g kg').split(' '));

  function singular(w) {
    if (w.length <= 3) return w;
    if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
    if (/(tomato|potato|mango)es$/.test(w)) return w.slice(0, -2);
    if (/(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2); // peaches, radishes
    if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
    return w;
  }

  function tokens(text) {
    return text.toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9%\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w && !/^\d+(\.\d+)?$/.test(w) && !DESCRIPTORS.has(w));
  }

  // A phrase is stored with its last word singularized, so "chicken breasts" and
  // "chicken breast" both find the same entry.
  function phraseKey(words) {
    return words.slice(0, -1).concat(singular(words[words.length - 1])).join(' ');
  }

  const LOOKUP = new Map();
  for (const cat of CATEGORIES) {
    for (const raw of cat.words.split(',')) {
      const words = tokens(raw);
      if (!words.length) continue;
      const key = phraseKey(words);
      if (!LOOKUP.has(key)) LOOKUP.set(key, cat.id);
    }
  }

  function cleanKey(name) {
    const words = tokens(name);
    return words.length ? phraseKey(words) : '';
  }

  function guessCategory(name, overrides) {
    const key = cleanKey(name);
    if (!key) return 'other';
    if (overrides && overrides[key]) return overrides[key];
    const words = tokens(name);
    if (words[0] === 'frozen') return 'frozen';
    for (let n = Math.min(4, words.length); n >= 1; n--) {
      // Scan right to left: the last words are usually the noun ("chocolate milk" → milk).
      for (let i = words.length - n; i >= 0; i--) {
        const slice = words.slice(i, i + n);
        const hit = LOOKUP.get(phraseKey(slice)) || LOOKUP.get(slice.join(' '));
        if (hit) return hit;
      }
    }
    return 'other';
  }

  // Everyday items offered by autocomplete, taken from the keyword lists above.
  // Skip words that only make sense as part of a longer name.
  const NOT_SUGGESTIONS = new Set(['tp', 'pop', 'deli', 'canned', 'frozen', 'produce', 'loaf', 'roll', 'bun',
    'roast', 'rib', 'brat', 'ice', 'swiss', 'cocoa', 'vanilla', 'stock', 'litter', 'cleaner', 'dressing',
    'seasoning', 'spices', 'snacks', 'fruit', 'veggies', 'vegetables', 'salad', 'pepper', 'oil', 'soap', 'qtips',
    'bandaids', 'lunchmeat', 'lightbulbs', 'breadcrumbs', 'cuties', 'ziploc']);
  // Things you buy several of read better as plurals ("eggs", "chicken wings").
  const COUNTABLE = new Set(('apple banana orange lemon lime grape strawberry blueberry raspberry blackberry cherry ' +
    'peach pear plum mango kiwi avocado tomato potato yam onion scallion shallot carrot cucumber zucchini pepper ' +
    'jalapeno poblano mushroom bean sprout beet radish leek clementine nectarine fig apricot ' +
    'bagel croissant muffin roll bun tortilla cupcake donut doughnut wrap scone ' +
    'breast thigh wing tender drumstick chop rib sausage dog meatball prawn scallop mussel clam ' +
    'egg popsicle pop dumpling potsticker sandwich nugget pickle chip pretzel cookie oreo gummy cake bar ' +
    'bulb plate cup razor pad bag').split(' '));
  function plural(name) {
    const words = name.split(' '), last = words[words.length - 1];
    if (!COUNTABLE.has(last)) return name;
    words[words.length - 1] =
      /[^aeiou]y$/.test(last) ? last.slice(0, -1) + 'ies' :
      /(tomato|potato|mango)$/.test(last) ? last + 'es' :
      /(ch|sh|s|x)$/.test(last) ? last + 'es' : last + 's';
    return words.join(' ');
  }

  const COMMON = [];
  const seen = new Set();
  for (const cat of CATEGORIES) {
    for (const raw of cat.words.split(',')) {
      const name = plural(raw.trim().replace(/\s+/g, ' '));
      if (!name || NOT_SUGGESTIONS.has(name) || seen.has(name)) continue;
      seen.add(name);
      COMMON.push({ name, category: cat.id });
    }
  }

  // ---------- amounts: "2 lbs ground beef", "milk x2", "La Croix 12 pack" ----------
  // alias -> [canonical id, singular label, plural label]
  const UNIT_DEFS = [
    ['lb', 'lb', 'lb', 'lb lbs pound pounds #'],
    ['oz', 'oz', 'oz', 'oz ounce ounces'],
    ['fl oz', 'fl oz', 'fl oz', 'floz fl.oz'],
    ['g', 'g', 'g', 'g gram grams gr'],
    ['kg', 'kg', 'kg', 'kg kilo kilos kilogram kilograms'],
    ['gal', 'gal', 'gal', 'gal gals gallon gallons'],
    ['qt', 'qt', 'qt', 'qt qts quart quarts'],
    ['pt', 'pt', 'pt', 'pt pint pints'],
    ['l', 'L', 'L', 'l liter liters litre litres'],
    ['ml', 'mL', 'mL', 'ml milliliter milliliters'],
    ['dozen', 'dozen', 'dozen', 'dozen dz doz'],
    ['ct', 'ct', 'ct', 'ct count'],
    ['pack', 'pack', 'packs', 'pack packs pk pkg pkgs package packages'],
    ['can', 'can', 'cans', 'can cans tin tins'],
    ['box', 'box', 'boxes', 'box boxes'],
    ['bag', 'bag', 'bags', 'bag bags'],
    ['bottle', 'bottle', 'bottles', 'bottle bottles btl'],
    ['jar', 'jar', 'jars', 'jar jars'],
    ['bunch', 'bunch', 'bunches', 'bunch bunches'],
    ['head', 'head', 'heads', 'head heads'],
    ['loaf', 'loaf', 'loaves', 'loaf loaves'],
    ['carton', 'carton', 'cartons', 'carton cartons'],
    ['container', 'container', 'containers', 'container containers tub tubs'],
    ['stick', 'stick', 'sticks', 'stick sticks'],
    ['roll', 'roll', 'rolls', 'roll rolls'],
    ['case', 'case', 'cases', 'case cases'],
    ['jug', 'jug', 'jugs', 'jug jugs'],
    ['block', 'block', 'blocks', 'block blocks'],
  ];
  const UNIT_ALIAS = new Map(), UNIT_LABEL = {};
  for (const [id, one, many, aliases] of UNIT_DEFS) {
    UNIT_LABEL[id] = [one, many];
    for (const a of aliases.split(' ')) UNIT_ALIAS.set(a, id);
  }
  const unitAlt = [...UNIT_ALIAS.keys()].sort((a, b) => b.length - a.length)
    .map(a => a.replace(/[.#]/g, '\\$&')).join('|');

  const WORD_NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
    nine: 9, ten: 10, eleven: 11, twelve: 12, half: .5, couple: 2, 'a couple': 2, 'a half': .5 };
  const FRAC = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
  const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*[½¼¾⅓⅔]|\\d+(?:\\.\\d+)?|\\.\\d+)`;
  const WORDS = `(?:a couple|a half|${Object.keys(WORD_NUM).filter(w => !w.includes(' ')).join('|')})`;

  function toNumber(s) {
    s = s.trim().toLowerCase();
    if (s in WORD_NUM) return WORD_NUM[s];
    let m;
    if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3];
    if ((m = s.match(/^(\d+)\/(\d+)$/))) return m[2] > 0 ? m[1] / m[2] : NaN;
    if ((m = s.match(/^(\d*)([½¼¾⅓⅔])$/))) return (+m[1] || 0) + FRAC[m[2]];
    return parseFloat(s);
  }
  const unitId = u => (u ? UNIT_ALIAS.get(u.toLowerCase().replace(/\.$/, '')) || null : null);
  const ok = q => Number.isFinite(q) && q > 0 && q < 10000;

  // Leading:  "2 lbs ground beef", "2lb beef", "1 1/2 cups", "a dozen eggs", "3 cans of beans", "2 x milk"
  const LEAD_UNIT = new RegExp(`^(${NUM}|${WORDS})\\s*-?\\s*(${unitAlt})\\.?\\s+(?:of\\s+)?(.+)$`, 'i');
  const LEAD_COUNT = new RegExp(`^(${NUM}|${WORDS})\\s*(?:x|×)?\\s+(.+)$`, 'i');
  const LEAD_BARE_UNIT = new RegExp(`^(dozen|${unitAlt})\\s+of\\s+(.+)$|^(dozen)\\s+(.+)$`, 'i');
  // Trailing: "milk x2", "milk 2x", "ground beef 2 lbs", "la croix 12 pack", "beef (2 lb)", "beef - 2 lb"
  const TRAIL_X = new RegExp(`^(.+?)\\s*(?:[x×]\\s*(${NUM})|(${NUM})\\s*[x×])$`, 'i');
  const TRAIL_UNIT = new RegExp(`^(.+?)\\s*[(,\\-–:]?\\s*(${NUM})\\s*-?\\s*(${unitAlt})\\.?\\s*\\)?$`, 'i');

  function parseAmount(text) {
    const s = String(text).trim().replace(/\s+/g, ' ');
    const none = { name: s, quantity: null, unit: null };
    let m;
    const done = (name, q, u) => {
      name = name.trim().replace(/^of\s+/i, '').replace(/[\s,\-–:(]+$/, '');
      // Something has to be left over for the name, and it can't be just a number or a unit.
      if (!name || /^[\d\s./]+$/.test(name) || unitId(name) || !ok(q)) return none;
      return { name, quantity: q, unit: u };
    };
    // "12 pack" (singular) means one 12-pack; "3 packs" means three packs.
    const packUnit = (typed, q) => (/^(pack|pk)$/i.test(typed) && q > 1 ? 'n-pack' : unitId(typed));
    if ((m = s.match(LEAD_UNIT))) return done(m[3], toNumber(m[1]), packUnit(m[2], toNumber(m[1])));
    if ((m = s.match(TRAIL_UNIT)) && !/\d$/.test(m[1])) return done(m[1], toNumber(m[2]), packUnit(m[3], toNumber(m[2])));
    if ((m = s.match(TRAIL_X))) return done(m[1], toNumber(m[2] || m[3]), null);
    if ((m = s.match(LEAD_BARE_UNIT))) return done(m[2] || m[4], 1, unitId(m[1] || m[3]));
    // A bare leading count ("3 avocados") only for digits or number words, not "a"/"an"
    // (so "a" in "a bag" is handled above, and "an apple" stays as typed).
    if ((m = s.match(LEAD_COUNT)) && !/^(a|an|half|a half)$/i.test(m[1]) && toNumber(m[1]) < 100) {
      return done(m[2], toNumber(m[1]), null);
    }
    return none;
  }

  // Just an amount, for editing an item's tag: "2 lb", "x3", "3", "a dozen". '' clears it.
  function parseAmountOnly(text) {
    const s = String(text).trim().toLowerCase().replace(/\s+/g, ' ');
    if (!s) return { quantity: null, unit: null };
    let m;
    if ((m = s.match(new RegExp(`^(?:[x×]\\s*)?(${NUM}|${WORDS})\\s*(?:[x×])?$`)))) {
      const q = toNumber(m[1]); return ok(q) ? { quantity: q, unit: null } : null;
    }
    if ((m = s.match(new RegExp(`^(${NUM}|${WORDS})?\\s*(${unitAlt})\\.?$`)))) {
      const q = m[1] ? toNumber(m[1]) : 1; return ok(q) ? { quantity: q, unit: unitId(m[2]) } : null;
    }
    return null;
  }

  function formatQty(q) {
    const whole = Math.floor(q + 1e-9), frac = q - whole;
    const glyph = [[.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾']].find(([v]) => Math.abs(frac - v) < .01);
    if (frac < .01) return String(whole);
    if (glyph) return (whole || '') + glyph[1];
    return String(Math.round(q * 100) / 100);
  }
  function formatAmount(quantity, unit) {
    if (quantity == null) return '';
    const q = Number(quantity);
    if (!unit) return q === 1 ? '' : `×${formatQty(q)}`;
    if (unit === 'n-pack') return `${formatQty(q)}-pack`;
    const [one, many] = UNIT_LABEL[unit] || [unit, unit];
    return `${formatQty(q)} ${q > 1 ? many : one}`;
  }

  const byId = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const api = { CATEGORIES, COMMON, byId, guessCategory, cleanKey, parseAmount, parseAmountOnly, formatAmount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Aisles = api;
})(this);
