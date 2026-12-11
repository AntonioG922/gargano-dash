# Grocery price check: prompts for Claude in Chrome

> **Monthly refreshes:** use the 💲 Prices tab in the app. Its "Copy the prompt" button builds this month's prompt (including any new items), and "Paste it here" imports the finished sheet. The prompts below are the original seeding run, kept for reference.

## One-shot overnight run (recommended)

Fills the Google Sheet row by row, so progress is saved as it goes. If it stops, run the same prompt again and it picks up where it left off.

```
Please fill in my grocery price-comparison Google Sheet. Work through it on your own until every row is done. I'm asleep, so don't stop to ask me questions; follow the rules below whenever you're unsure.

THE SHEET: https://docs.google.com/spreadsheets/d/1xSD-N4zVGdXoGbc_408h1wqsKkTRZm8-G9kvxiVrZVw/edit
Each row is one grocery item. Column B is the item, column C ("look for") says which form or size to pick. You fill in columns E-N.

THE STORES (Chelsea, Manhattan, zip 10011):
- Trader Joe's Chelsea, 675 6th Ave (at 21st St). Search on traderjoes.com.
- Whole Foods Market Chelsea, 250 7th Ave (at 24th St). Search on wholefoodsmarket.com with the store set to Chelsea. If it shows no prices there, use Amazon's Whole Foods storefront with delivery set to 10011.

FOR EACH ROW, starting at the first row whose status (column N) is not "done":
1. Search the item at Trader Joe's. Pick the closest everyday match: the store's own brand, regular (not organic) unless only organic exists, close to the size in "look for".
   Fill in: E = product name, F = regular price as a plain number (e.g. 3.49), G = package size exactly as listed (e.g. 16 oz, 1 lb, each, per lb), H = sale price only if there is one.
2. Do the same at Whole Foods: I = product name, J = price, K = size, L = sale or Prime-member price if any.
3. If a store doesn't carry the item or shows no price, leave its price blank and write "TJ: not listed" or "WF: not listed" in M (notes). Never guess a price.
4. Set N (status) to "done". Then move on to the next row.

RULES:
- Save as you go: write each row into the sheet right after you look it up. Don't collect results to enter later.
- Normal pace, one search at a time. Don't sign in to any store, add to cart, or buy anything.
- If one store shows a CAPTCHA, "verify you're human" page, or login wall, don't try to get around it. Write "TJ: blocked" or "WF: blocked" in notes and keep going with the other store. If that store blocks you 3 times in a row, stop checking it and fill in only the other store for the remaining rows.
- If a page won't load, try once more, then note it and move on.
- Don't change rows marked "done", the item names, or the column headers.

When every row is "done", write a short summary in the chat: how many rows have both prices, only one, or neither, and anything that went wrong.
```

## Batches (alternative)

Run each batch in its **own new Claude in Chrome conversation**. Copy everything inside one box, paste it in, and paste the CSV it gives you back to Claude Code.

## Batch 1 of 4: Produce (44 items, ~88 lookups)

```
I want to compare grocery prices between two stores near me in Chelsea, Manhattan (I live on W 23rd St):
- Trader Joe's Chelsea: 675 6th Ave (at 21st St). Website: traderjoes.com
- Whole Foods Market Chelsea: 250 7th Ave (at 24th St). Website: wholefoodsmarket.com, with the store set to Chelsea. If prices only show on Amazon, use Amazon's Whole Foods storefront with delivery set to 10011.

For EACH item below, look it up at BOTH stores and record the product you'd normally buy:
- Pick the closest everyday match (prefer the store's own brand, e.g. Trader Joe's brand or Whole Foods 365; regular, not organic, unless only organic exists). The note in parentheses says which form or size to look for.
- Record the regular shelf price. If there's a sale or Prime-member price, put it in sale_price.
- Record the package size exactly as listed (e.g. 16 oz, 1 lb, 6 ct, each, per lb).
- If the store doesn't carry it or doesn't show a price, write "not listed" in notes and leave price empty. Don't guess.

Ground rules:
- Just search and read product pages at a normal pace, one item at a time. Don't sign in, add anything to a cart, or buy anything.
- If you hit a login wall, a CAPTCHA, or a "verify you're human" page, stop and tell me instead of working around it.

Output: after every 5 items, print the rows you have so far. At the end, give me ALL results as one CSV block with exactly these columns:
item,store,product_name,price,size,sale_price,url,notes
- item: copy the item name exactly as written below, without the part in parentheses.
- store: "Trader Joe's" or "Whole Foods".
- price and sale_price: plain numbers (e.g. 3.49).
- One row per item per store.

Items (batch 1 of 4: Produce):
1. baby carrots (1 lb bag)
2. bell peppers (single, red)
3. blueberries (pint / 6 oz)
4. butter lettuce (head)
5. ginger (fresh root)
6. habanero pepper
7. lemons
8. limes
9. Russet potatoes (5 lb bag)
10. raspberries (6 oz)
11. scotch bonnet pepper
12. sweet potatoes
13. bananas
14. apples (Honeycrisp)
15. avocados (Hass)
16. strawberries (1 lb)
17. red seedless grapes
18. navel oranges
19. clementines (bag)
20. yellow onions
21. red onions
22. garlic (head)
23. scallions / green onions (bunch)
24. cilantro (bunch)
25. flat-leaf parsley (bunch)
26. fresh basil
27. baby spinach (bag)
28. kale (bunch or bag)
29. romaine hearts
30. spring mix (bag)
31. cucumbers
32. zucchini
33. broccoli crowns
34. cauliflower (head)
35. cherry or grape tomatoes (pint)
36. Roma tomatoes
37. mushrooms (8 oz, white or baby bella)
38. jalapeños
39. celery (bunch)
40. carrots (whole, 2 lb bag)
41. green beans
42. asparagus (bunch)
43. mango
44. pineapple (whole)

That's 44 items, so the CSV should have about 88 rows.
```

## Batch 2 of 4: Meat, seafood, dairy & eggs (35 items, ~70 lookups)

```
I want to compare grocery prices between two stores near me in Chelsea, Manhattan (I live on W 23rd St):
- Trader Joe's Chelsea: 675 6th Ave (at 21st St). Website: traderjoes.com
- Whole Foods Market Chelsea: 250 7th Ave (at 24th St). Website: wholefoodsmarket.com, with the store set to Chelsea. If prices only show on Amazon, use Amazon's Whole Foods storefront with delivery set to 10011.

For EACH item below, look it up at BOTH stores and record the product you'd normally buy:
- Pick the closest everyday match (prefer the store's own brand, e.g. Trader Joe's brand or Whole Foods 365; regular, not organic, unless only organic exists). The note in parentheses says which form or size to look for.
- Record the regular shelf price. If there's a sale or Prime-member price, put it in sale_price.
- Record the package size exactly as listed (e.g. 16 oz, 1 lb, 6 ct, each, per lb).
- If the store doesn't carry it or doesn't show a price, write "not listed" in notes and leave price empty. Don't guess.

Ground rules:
- Just search and read product pages at a normal pace, one item at a time. Don't sign in, add anything to a cart, or buy anything.
- If you hit a login wall, a CAPTCHA, or a "verify you're human" page, stop and tell me instead of working around it.

Output: after every 5 items, print the rows you have so far. At the end, give me ALL results as one CSV block with exactly these columns:
item,store,product_name,price,size,sale_price,url,notes
- item: copy the item name exactly as written below, without the part in parentheses.
- store: "Trader Joe's" or "Whole Foods".
- price and sale_price: plain numbers (e.g. 3.49).
- One row per item per store.

Items (batch 2 of 4: Meat, seafood, dairy & eggs):
1. chicken breasts (boneless skinless)
2. chicken thighs (boneless skinless)
3. whole chicken
4. rotisserie chicken
5. ground turkey
6. ground sausage (pork, bulk)
7. Italian sausage links
8. ground beef (85/15)
9. steak (NY strip or ribeye)
10. pork chops
11. pork tenderloin
12. bacon
13. sliced deli turkey
14. sliced ham
15. salmon fillet
16. cod or white fish fillet
17. shrimp (raw, frozen bag)
18. eggs (dozen, large)
19. egg whites (liquid carton)
20. whole milk (half gallon)
21. oat milk
22. almond milk
23. heavy cream
24. half and half
25. butter (unsalted)
26. plain Greek yogurt (32 oz)
27. sour cream
28. cream cheese
29. shredded mozzarella
30. cheddar cheese (block)
31. parmesan (wedge or grated)
32. feta
33. cottage cheese
34. ricotta
35. string cheese

That's 35 items, so the CSV should have about 70 rows.
```

## Batch 3 of 4: Pantry (42 items, ~84 lookups)

```
I want to compare grocery prices between two stores near me in Chelsea, Manhattan (I live on W 23rd St):
- Trader Joe's Chelsea: 675 6th Ave (at 21st St). Website: traderjoes.com
- Whole Foods Market Chelsea: 250 7th Ave (at 24th St). Website: wholefoodsmarket.com, with the store set to Chelsea. If prices only show on Amazon, use Amazon's Whole Foods storefront with delivery set to 10011.

For EACH item below, look it up at BOTH stores and record the product you'd normally buy:
- Pick the closest everyday match (prefer the store's own brand, e.g. Trader Joe's brand or Whole Foods 365; regular, not organic, unless only organic exists). The note in parentheses says which form or size to look for.
- Record the regular shelf price. If there's a sale or Prime-member price, put it in sale_price.
- Record the package size exactly as listed (e.g. 16 oz, 1 lb, 6 ct, each, per lb).
- If the store doesn't carry it or doesn't show a price, write "not listed" in notes and leave price empty. Don't guess.

Ground rules:
- Just search and read product pages at a normal pace, one item at a time. Don't sign in, add anything to a cart, or buy anything.
- If you hit a login wall, a CAPTCHA, or a "verify you're human" page, stop and tell me instead of working around it.

Output: after every 5 items, print the rows you have so far. At the end, give me ALL results as one CSV block with exactly these columns:
item,store,product_name,price,size,sale_price,url,notes
- item: copy the item name exactly as written below, without the part in parentheses.
- store: "Trader Joe's" or "Whole Foods".
- price and sale_price: plain numbers (e.g. 3.49).
- One row per item per store.

Items (batch 3 of 4: Pantry):
1. rolled oats
2. ground allspice (jar)
3. dried thyme
4. ground cinnamon
5. ground cumin
6. paprika
7. garlic powder
8. black pepper
9. kosher salt
10. olive oil (extra virgin)
11. vegetable or canola oil
12. all-purpose flour
13. granulated sugar
14. brown sugar
15. spaghetti
16. penne
17. jasmine rice
18. brown rice
19. quinoa
20. black beans (canned)
21. chickpeas (canned)
22. kidney beans (canned)
23. diced tomatoes (canned)
24. tomato paste
25. marinara sauce (jar)
26. chicken broth (32 oz carton)
27. coconut milk (canned)
28. canned tuna
29. peanut butter
30. honey
31. maple syrup
32. soy sauce
33. hot sauce
34. ketchup
35. Dijon mustard
36. mayonnaise
37. apple cider vinegar
38. salsa (jar)
39. sandwich bread (loaf)
40. flour tortillas
41. granola
42. cereal (plain, like O's or flakes)

That's 42 items, so the CSV should have about 84 rows.
```

## Batch 4 of 4: Frozen, snacks, drinks & bakery (30 items, ~60 lookups)

```
I want to compare grocery prices between two stores near me in Chelsea, Manhattan (I live on W 23rd St):
- Trader Joe's Chelsea: 675 6th Ave (at 21st St). Website: traderjoes.com
- Whole Foods Market Chelsea: 250 7th Ave (at 24th St). Website: wholefoodsmarket.com, with the store set to Chelsea. If prices only show on Amazon, use Amazon's Whole Foods storefront with delivery set to 10011.

For EACH item below, look it up at BOTH stores and record the product you'd normally buy:
- Pick the closest everyday match (prefer the store's own brand, e.g. Trader Joe's brand or Whole Foods 365; regular, not organic, unless only organic exists). The note in parentheses says which form or size to look for.
- Record the regular shelf price. If there's a sale or Prime-member price, put it in sale_price.
- Record the package size exactly as listed (e.g. 16 oz, 1 lb, 6 ct, each, per lb).
- If the store doesn't carry it or doesn't show a price, write "not listed" in notes and leave price empty. Don't guess.

Ground rules:
- Just search and read product pages at a normal pace, one item at a time. Don't sign in, add anything to a cart, or buy anything.
- If you hit a login wall, a CAPTCHA, or a "verify you're human" page, stop and tell me instead of working around it.

Output: after every 5 items, print the rows you have so far. At the end, give me ALL results as one CSV block with exactly these columns:
item,store,product_name,price,size,sale_price,url,notes
- item: copy the item name exactly as written below, without the part in parentheses.
- store: "Trader Joe's" or "Whole Foods".
- price and sale_price: plain numbers (e.g. 3.49).
- One row per item per store.

Items (batch 4 of 4: Frozen, snacks, drinks & bakery):
1. frozen mixed berries
2. frozen broccoli
3. frozen peas
4. frozen cauliflower rice
5. frozen pizza
6. ice cream (pint)
7. frozen dumplings or potstickers
8. frozen waffles
9. tortilla chips
10. pretzels
11. popcorn
12. almonds
13. cashews
14. dark chocolate bar
15. crackers
16. hummus
17. guacamole
18. olives (jar)
19. pickles (jar)
20. jam or preserves
21. applesauce
22. ground coffee (12 oz)
23. tea bags (black or green)
24. sparkling water
25. orange juice
26. kombucha
27. bagels
28. English muffins
29. pita bread
30. sourdough bread (loaf)

That's 30 items, so the CSV should have about 60 rows.
```
