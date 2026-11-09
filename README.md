# Our Kitchen 🧺

A cozy shared dashboard with two tabs:
- **🛒 Groceries**: a shared list that sorts items into store aisles, with autocomplete.
- **🪴 Plants**: an animated plant that droops as it gets thirsty. Tap "I watered it!" to log a watering.

## Files
- `index.html`: the app
- `categories.js`: the aisle list and the keywords used to sort items into aisles. Edit it to teach it new words.
- `plants.js` / `plants.css`: the plant tracker and its drawing.

Backend: Supabase project **home-dashboard** (`lrknpkpkecvstrlaxyab`).

## 1. Put it online (pick one)
**Netlify Drop (easiest, about 1 minute):** go to https://app.netlify.com/drop and drag the whole `home-dashboard` folder onto the page. You'll get a URL like `https://cozy-kitchen-123.netlify.app`.

**GitHub Pages:** push this folder to a repo, then turn on Settings → Pages → "Deploy from branch".

## 2. Tell Supabase your URL
Supabase dashboard → home-dashboard → Authentication → URL Configuration:
- **Site URL:** your new URL
- **Redirect URLs:** add the same URL

This makes the "confirm your email" link bring you back to the app.

## 3. Let your wife in
Supabase dashboard → SQL Editor → run:
```sql
insert into public.household_members (email) values ('her-email@example.com');
```
Then she opens the app, taps **Make an account**, and confirms her email.

## 4. Add it to your home screens
- **iPhone:** open the URL in Safari → Share → **Add to Home Screen**
- **Android:** open it in Chrome → ⋮ menu → **Add to Home screen**

## How the sorting works
Each item is matched against keyword phrases, and the longest phrase wins. That's why "peanut butter" goes to Condiments and "hot dog buns" to Bakery. If it gets one wrong, tap 🏷️ and pick the right aisle. The app saves that choice, so both of you get the same aisle next time.
