// Make My Meal — food database
// n = name, k = kcal per standard serving, p/c/f = protein/carbs/fat (g)
// t = tags:  M meat, F fish, E egg, D dairy, S soy, N nuts, G gluten,
//            R root veg (not Jain), O onion/garlic (made without for Jain),
//            H high glycaemic (avoided for diabetes/PCOS/fatty liver), P avoid in pregnancy, Y spicy (avoided for acidity)
// cu = cuisine: north | south | guj | cont | any
// g  = ingredient keys (see INGREDIENTS) — used for the grocery list, dislikes and budget
// r  = short recipe

export const INGREDIENTS = {
  // grains & flours
  poha: ["Poha (flattened rice)", "Grains & flours"], rava: ["Rava / sooji", "Grains & flours"], oats: ["Oats", "Grains & flours"],
  atta: ["Whole-wheat atta", "Grains & flours"], mgbread: ["Multigrain / brown bread", "Grains & flours"], rice: ["Rice", "Grains & flours"],
  brice: ["Brown rice", "Grains & flours"], quinoa: ["Quinoa", "Grains & flours"], jowar: ["Jowar atta", "Grains & flours"],
  ragi: ["Ragi flour", "Grains & flours"], daliya: ["Daliya (broken wheat)", "Grains & flours"], besan: ["Besan", "Grains & flours"],
  batter: ["Idli / dosa batter", "Grains & flours"], sabudana: ["Sabudana", "Grains & flours"], samak: ["Samak rice (barnyard millet)", "Grains & flours"],
  rajgira: ["Rajgira atta", "Grains & flours"], kuttu: ["Kuttu atta", "Grains & flours"],
  // dal & pulses
  moong: ["Moong dal", "Dal & pulses"], toor: ["Toor dal", "Dal & pulses"], chanadal: ["Chana dal", "Dal & pulses"], rajma: ["Rajma", "Dal & pulses"],
  chole: ["Kabuli chana", "Dal & pulses"], rchana: ["Roasted chana", "Dal & pulses"], sprouts: ["Moong sprouts", "Dal & pulses"],
  // dairy
  milk: ["Milk", "Dairy"], curd: ["Curd / dahi", "Dairy"], paneer: ["Paneer", "Dairy"], gyog: ["Greek yogurt / hung curd", "Dairy"],
  // protein
  eggs: ["Eggs", "Eggs, meat & fish"], chicken: ["Chicken (boneless)", "Eggs, meat & fish"], fish: ["Fish (rohu / salmon)", "Eggs, meat & fish"],
  tofu: ["Tofu", "Soy"], soya: ["Soya chunks", "Soy"], soymilk: ["Soy milk", "Soy"], soynuts: ["Roasted soya nuts", "Soy"],
  // vegetables
  onion: ["Onion", "Vegetables"], tomato: ["Tomato", "Vegetables"], mixveg: ["Mixed vegetables", "Vegetables"], palak: ["Spinach (palak)", "Vegetables"],
  bhindi: ["Bhindi", "Vegetables"], lauki: ["Lauki", "Vegetables"], cabbage: ["Cabbage", "Vegetables"], beans: ["French beans", "Vegetables"],
  capsicum: ["Capsicum", "Vegetables"], cucumber: ["Cucumber", "Vegetables"], carrot: ["Carrot", "Vegetables"], methi: ["Methi leaves", "Vegetables"],
  corn: ["Sweet corn", "Vegetables"], lemon: ["Lemon", "Vegetables"], herbs: ["Coriander & mint", "Vegetables"], potato: ["Potato", "Vegetables"],
  sweetpotato: ["Sweet potato", "Vegetables"],
  // fruit
  banana: ["Banana", "Fruit"], apple: ["Apple", "Fruit"], fruit: ["Seasonal fruit", "Fruit"], berries: ["Berries", "Fruit"],
  dates: ["Dates", "Fruit"], cocowater: ["Coconut water", "Fruit"], coconut: ["Coconut (fresh / desiccated)", "Fruit"],
  // nuts & seeds
  almonds: ["Almonds", "Nuts & seeds"], peanuts: ["Peanuts", "Nuts & seeds"], walnuts: ["Walnuts", "Nuts & seeds"], chia: ["Chia seeds", "Nuts & seeds"],
  pb: ["Peanut butter", "Nuts & seeds"], mixnuts: ["Mixed nuts", "Nuts & seeds"], makhana: ["Makhana", "Nuts & seeds"],
  // other
  hummus: ["Hummus", "Other"], greentea: ["Green tea", "Other"], coffee: ["Coffee", "Other"], turmeric: ["Turmeric", "Other"],
};

// Ingredients that make a meal costly — skipped on a low budget
export const PRICEY = ["quinoa", "gyog", "berries", "chia", "walnuts", "tofu", "hummus", "almonds", "mixnuts", "pb"];

// Foods people commonly dislike → ingredient keys
export const DISLIKES = {
  paneer: ["Paneer", ["paneer"]], eggs: ["Eggs", ["eggs"]], chicken: ["Chicken", ["chicken"]], fish: ["Fish", ["fish"]],
  tofu: ["Tofu", ["tofu"]], soya: ["Soya chunks / soy milk", ["soya", "soymilk", "soynuts"]], oats: ["Oats", ["oats"]],
  curd: ["Curd / raita / buttermilk", ["curd", "gyog"]], milk: ["Milk", ["milk"]], bhindi: ["Bhindi", ["bhindi"]], lauki: ["Lauki", ["lauki"]],
  cabbage: ["Cabbage", ["cabbage"]], palak: ["Spinach", ["palak"]], rajma: ["Rajma", ["rajma"]], chole: ["Chole", ["chole"]],
  peanuts: ["Peanuts / peanut butter", ["peanuts", "pb"]], quinoa: ["Quinoa", ["quinoa"]], banana: ["Banana", ["banana"]],
  dates: ["Dates", ["dates"]], coconut: ["Coconut", ["coconut", "cocowater"]], sprouts: ["Sprouts", ["sprouts"]], besan: ["Besan dishes", ["besan"]],
};

export const FOODS = {
  breakfast: [
    { n: "Vegetable poha with peanuts", k: 300, p: 7, c: 50, f: 8, t: "ONH", cu: "guj", g: ["poha", "peanuts", "onion", "mixveg", "lemon"], r: "Rinse poha and drain. Sauté mustard seeds, curry leaves, onion and peas in 1 tsp oil, add turmeric, salt and poha. Mix gently, steam 2 min, finish with peanuts, lemon and coriander." },
    { n: "Vegetable upma", k: 290, p: 7, c: 45, f: 9, t: "OG", cu: "south", g: ["rava", "onion", "mixveg"], r: "Dry-roast rava till aromatic. Sauté mustard seeds, onion and chopped veg in 1 tsp oil, add 2½ cups hot water and salt. Stir in rava slowly and cook 3–4 min till fluffy." },
    { n: "Moong dal chilla (2) with mint chutney", k: 280, p: 16, c: 36, f: 8, t: "O", cu: "north", g: ["moong", "onion", "herbs"], r: "Soak moong dal 4 h, grind with ginger, chilli and salt. Spread thin on a hot tawa with a few drops of oil, add chopped onion, cook both sides. Serve with mint-coriander chutney." },
    { n: "Besan chilla (2) with curd", k: 300, p: 14, c: 34, f: 11, t: "OD", cu: "north", g: ["besan", "onion", "tomato", "curd"], r: "Whisk besan with water, salt, ajwain, chopped onion and tomato into a pouring batter. Cook thin chillas on a lightly oiled tawa. Serve with a bowl of curd." },
    { n: "Idli (3) with sambar", k: 320, p: 11, c: 60, f: 4, t: "OH", cu: "south", g: ["batter", "toor", "mixveg"], r: "Steam idli batter in greased moulds for 10–12 min. For sambar, pressure-cook toor dal, add boiled veg, tamarind and sambar powder, simmer and temper with mustard seeds." },
    { n: "Ragi dosa (2) with coconut chutney", k: 290, p: 8, c: 46, f: 8, t: "", cu: "south", g: ["ragi", "rava", "coconut"], r: "Mix ragi flour, a little rava, salt and water into a thin batter; rest 10 min. Pour on a hot tawa and cook till crisp. Grind coconut with roasted chana and salt for chutney." },
    { n: "Oats porridge with milk, banana & almonds", k: 330, p: 13, c: 50, f: 9, t: "DN", cu: "cont", g: ["oats", "milk", "banana", "almonds"], r: "Simmer ½ cup oats in 1 cup milk for 4–5 min, stirring. Top with sliced banana, chopped almonds and a pinch of cinnamon. No added sugar needed." },
    { n: "Overnight oats with soy milk, chia & berries", k: 320, p: 13, c: 48, f: 9, t: "S", cu: "cont", g: ["oats", "soymilk", "chia", "berries"], r: "Mix ½ cup oats, 1 tbsp chia and 1 cup soy milk in a jar. Refrigerate overnight. Top with berries or any seasonal fruit in the morning." },
    { n: "Masala omelette (2 eggs) + 2 multigrain toasts", k: 340, p: 20, c: 28, f: 16, t: "EOGY", cu: "any", g: ["eggs", "onion", "tomato", "mgbread"], r: "Beat 2 eggs with chopped onion, tomato, chilli, coriander and salt. Cook in 1 tsp oil, fold and serve with 2 toasted multigrain slices." },
    { n: "Boiled eggs (3) + 2 brown-bread toasts", k: 360, p: 24, c: 28, f: 15, t: "EG", cu: "cont", g: ["eggs", "mgbread"], r: "Boil eggs 9–10 min, cool in water and peel. Sprinkle salt and pepper. Serve with 2 toasted brown-bread slices." },
    { n: "Paneer & veggie multigrain sandwich", k: 330, p: 17, c: 32, f: 14, t: "DG", cu: "any", g: ["paneer", "mgbread", "cucumber", "tomato", "capsicum"], r: "Crumble 60 g paneer with salt, pepper and chaat masala. Layer on multigrain bread with cucumber, tomato and capsicum. Grill or toast till golden." },
    { n: "Greek yogurt bowl with fruit & seeds", k: 300, p: 18, c: 36, f: 9, t: "D", cu: "cont", g: ["gyog", "fruit", "chia"], r: "Spoon 200 g Greek yogurt (or hung curd) into a bowl. Top with chopped seasonal fruit and 1 tbsp mixed seeds." },
    { n: "Tofu scramble + 2 multigrain toasts", k: 320, p: 20, c: 28, f: 13, t: "SGO", cu: "cont", g: ["tofu", "onion", "tomato", "mgbread"], r: "Crumble 120 g tofu. Sauté onion and tomato in 1 tsp oil, add turmeric, salt, pepper and tofu, cook 3–4 min. Serve with 2 toasts." },
    { n: "Egg & veggie whole-wheat wrap", k: 350, p: 19, c: 34, f: 14, t: "EGO", cu: "any", g: ["eggs", "atta", "onion", "capsicum"], r: "Make a thin 2-egg omelette with onion and capsicum. Place on a whole-wheat roti, add a spoon of mint chutney, roll up and toast lightly." },
    { n: "Peanut-butter banana toast (2 slices)", k: 360, p: 13, c: 44, f: 15, t: "GN", cu: "cont", g: ["mgbread", "pb", "banana"], r: "Toast 2 slices of multigrain bread, spread 1 tbsp peanut butter, top with banana slices and a pinch of cinnamon." },
    { n: "Methi thepla (2) with curd", k: 320, p: 10, c: 42, f: 12, t: "GD", cu: "guj", g: ["atta", "methi", "curd"], r: "Knead atta with chopped methi, curd, turmeric, chilli and salt. Roll thin and roast on a tawa with very little oil. Serve with curd." },
    { n: "Vegetable daliya (broken wheat)", k: 280, p: 9, c: 48, f: 6, t: "G", cu: "north", g: ["daliya", "mixveg"], r: "Roast daliya 2 min. Add chopped veg, salt, turmeric and 3 cups water; pressure-cook 2 whistles. Finish with lemon and coriander." },
    { n: "Chicken & veggie whole-wheat sandwich", k: 340, p: 26, c: 32, f: 11, t: "MG", cu: "cont", g: ["chicken", "mgbread", "cucumber", "tomato"], r: "Shred 80 g boiled or grilled chicken, mix with hung curd, pepper and salt. Fill multigrain bread with chicken, cucumber and tomato, then toast." },
  ],
  midMorning: [
    { n: "Apple + 10 almonds", k: 160, p: 4, c: 22, f: 7, t: "N", cu: "any", g: ["apple", "almonds"], r: "Slice an apple and eat with 10 almonds (soaked overnight is even better)." },
    { n: "Banana + 15 g roasted peanuts", k: 190, p: 6, c: 28, f: 7, t: "NH", cu: "any", g: ["banana", "peanuts"], r: "One medium banana with a small handful of roasted peanuts." },
    { n: "Buttermilk (chaas) + 30 g roasted chana", k: 170, p: 10, c: 22, f: 4, t: "D", cu: "any", g: ["curd", "rchana"], r: "Blend ½ cup curd with 1 cup water, roasted jeera, salt and mint. Have with 30 g roasted chana." },
    { n: "Seasonal fruit bowl (guava, orange, pomegranate)", k: 150, p: 2, c: 34, f: 1, t: "", cu: "any", g: ["fruit"], r: "Chop 1½ cups of seasonal fruit. Add a pinch of chaat masala and lemon if you like." },
    { n: "Coconut water + 5 walnut halves", k: 140, p: 3, c: 12, f: 9, t: "N", cu: "any", g: ["cocowater", "walnuts"], r: "One glass of fresh coconut water with 5 walnut halves." },
    { n: "Greek yogurt (150 g)", k: 130, p: 15, c: 8, f: 4, t: "D", cu: "any", g: ["gyog"], r: "150 g Greek yogurt or hung curd, plain or with a few berries." },
    { n: "Roasted makhana (30 g)", k: 110, p: 3, c: 20, f: 1, t: "", cu: "any", g: ["makhana"], r: "Dry-roast makhana on low flame till crisp, toss with ½ tsp ghee, salt and pepper." },
    { n: "Boiled eggs (2)", k: 150, p: 12, c: 1, f: 10, t: "E", cu: "any", g: ["eggs"], r: "Boil 2 eggs 9–10 min, peel and season with salt and pepper." },
    { n: "Steamed moong sprouts salad", k: 150, p: 10, c: 24, f: 1, t: "O", cu: "any", g: ["sprouts", "onion", "tomato", "lemon"], r: "Steam sprouts 5 min (safer than raw). Toss with chopped onion, tomato, lemon, salt and chaat masala." },
    { n: "Soy milk (1 glass) + 1 fruit", k: 170, p: 8, c: 25, f: 4, t: "S", cu: "any", g: ["soymilk", "fruit"], r: "One glass of unsweetened soy milk with any fruit." },
  ],
  lunch: [
    { n: "2 roti + dal tadka + mixed-veg sabzi + salad", k: 520, p: 20, c: 78, f: 14, t: "GO", cu: "north", g: ["atta", "toor", "mixveg", "onion", "tomato", "cucumber"], r: "Pressure-cook toor dal, temper with jeera, garlic, onion and tomato. Stir-fry mixed veg with spices. Serve with 2 rotis and a cucumber-tomato salad." },
    { n: "Brown rice + rajma + salad", k: 520, p: 20, c: 86, f: 9, t: "OY", cu: "north", g: ["brice", "rajma", "onion", "tomato", "cucumber"], r: "Soak rajma overnight and pressure-cook. Simmer in an onion-tomato masala for 10 min. Serve with 1 cup cooked brown rice and salad." },
    { n: "Rice + sambar + beans poriyal + curd", k: 540, p: 17, c: 88, f: 12, t: "ODH", cu: "south", g: ["rice", "toor", "mixveg", "beans", "coconut", "curd"], r: "Make sambar with toor dal and veg. For poriyal, stir-fry chopped beans with mustard seeds and grated coconut. Serve with 1 cup rice and curd." },
    { n: "2 roti + palak paneer + salad", k: 560, p: 26, c: 58, f: 24, t: "GDO", cu: "north", g: ["atta", "palak", "paneer", "onion", "tomato", "cucumber"], r: "Blanch and purée spinach. Cook with onion, garlic, tomato and spices, add 80 g paneer cubes and simmer 3 min. Serve with 2 rotis and salad." },
    { n: "2 roti + chole + cucumber raita", k: 560, p: 22, c: 80, f: 15, t: "GDOY", cu: "north", g: ["atta", "chole", "onion", "tomato", "curd", "cucumber"], r: "Soak kabuli chana overnight and pressure-cook. Simmer in onion-tomato masala with chole masala. Serve with 2 rotis and cucumber raita." },
    { n: "Quinoa veg pulao + moong dal + salad", k: 500, p: 20, c: 76, f: 12, t: "O", cu: "any", g: ["quinoa", "mixveg", "moong", "onion", "cucumber"], r: "Rinse quinoa, cook with sautéed veg, whole spices and 2× water for 15 min. Serve with a bowl of yellow moong dal and salad." },
    { n: "2 roti + chicken curry + salad", k: 580, p: 40, c: 52, f: 22, t: "MGOY", cu: "north", g: ["atta", "chicken", "onion", "tomato", "curd", "cucumber"], r: "Marinate 120 g chicken in curd and spices. Cook in an onion-tomato masala with 2 tsp oil till tender. Serve with 2 rotis and salad." },
    { n: "Rice + fish curry (rohu / salmon) + salad", k: 560, p: 36, c: 66, f: 15, t: "FO", cu: "south", g: ["rice", "fish", "onion", "tomato", "coconut", "cucumber"], r: "Simmer 120 g fish pieces in a tomato-onion or light coconut gravy for 8–10 min. Serve with 1 cup rice and salad." },
    { n: "Grilled chicken quinoa bowl with veggies", k: 500, p: 42, c: 40, f: 18, t: "M", cu: "cont", g: ["chicken", "quinoa", "mixveg", "lemon"], r: "Grill 120 g chicken rubbed with lemon, pepper and paprika. Serve over ¾ cup cooked quinoa with sautéed veggies." },
    { n: "2 roti + egg curry (2 eggs) + salad", k: 540, p: 26, c: 56, f: 22, t: "EGOY", cu: "north", g: ["atta", "eggs", "onion", "tomato", "cucumber"], r: "Halve 2 boiled eggs and simmer in an onion-tomato masala for 5 min. Serve with 2 rotis and salad." },
    { n: "Tofu veggie stir-fry with brown rice", k: 520, p: 26, c: 66, f: 16, t: "SO", cu: "cont", g: ["tofu", "brice", "mixveg", "capsicum", "onion"], r: "Pan-sear 120 g tofu cubes. Stir-fry with capsicum, beans and onion, a dash of soy sauce and garlic. Serve with 1 cup brown rice." },
    { n: "2 roti + moong dal + lauki sabzi + salad", k: 480, p: 20, c: 74, f: 11, t: "G", cu: "north", g: ["atta", "moong", "lauki", "tomato", "cucumber"], r: "Cook yellow moong dal with turmeric and temper with jeera. Cook lauki with tomato and mild spices. Serve with 2 rotis and salad." },
    { n: "Moong-dal vegetable khichdi + curd + salad", k: 480, p: 18, c: 78, f: 10, t: "D", cu: "guj", g: ["rice", "moong", "mixveg", "curd", "cucumber"], r: "Pressure-cook rice and moong dal (1:1) with chopped veg, turmeric and salt. Temper with ghee and jeera. Serve with curd and salad." },
    { n: "2 roti + toor dal + bhindi sabzi + small rice", k: 560, p: 18, c: 90, f: 13, t: "G", cu: "guj", g: ["atta", "toor", "bhindi", "rice"], r: "Make Gujarati-style toor dal. Stir-fry bhindi with besan-free masala till crisp. Serve with 2 rotis and ½ cup rice." },
    { n: "Jowar roti (2) + mixed dal + cabbage sabzi", k: 480, p: 19, c: 76, f: 11, t: "", cu: "guj", g: ["jowar", "toor", "moong", "cabbage"], r: "Knead jowar atta with warm water, pat into rotis and roast on a tawa. Serve with mixed dal and a light cabbage stir-fry." },
  ],
  eveningSnack: [
    { n: "Green tea + 30 g roasted chana", k: 120, p: 6, c: 18, f: 2, t: "", cu: "any", g: ["greentea", "rchana"], r: "A cup of green tea with a small bowl of roasted chana." },
    { n: "Paneer tikka (75 g)", k: 200, p: 14, c: 6, f: 14, t: "D", cu: "north", g: ["paneer", "curd", "capsicum"], r: "Marinate paneer cubes and capsicum in curd, tikka masala and salt for 15 min. Grill or pan-roast till charred." },
    { n: "Sprouts bhel (steamed sprouts)", k: 180, p: 7, c: 30, f: 3, t: "O", cu: "north", g: ["sprouts", "onion", "tomato", "lemon"], r: "Toss steamed sprouts with onion, tomato, a few puffed-rice, lemon, chaat masala and coriander." },
    { n: "Hummus with carrot & cucumber sticks", k: 180, p: 6, c: 18, f: 9, t: "R", cu: "cont", g: ["hummus", "carrot", "cucumber"], r: "3 tbsp hummus (or blend boiled chana with lemon, garlic and a little sesame) with carrot and cucumber sticks." },
    { n: "Peanut chaat (40 g)", k: 220, p: 10, c: 10, f: 16, t: "NOY", cu: "any", g: ["peanuts", "onion", "tomato", "lemon"], r: "Boil peanuts 10 min with salt. Toss with onion, tomato, lemon, chilli and chaat masala." },
    { n: "Fruit + 1 tbsp peanut butter", k: 190, p: 4, c: 25, f: 8, t: "N", cu: "any", g: ["apple", "pb"], r: "Slice an apple or banana and dip in 1 tbsp peanut butter." },
    { n: "Boiled egg chaat (2 eggs)", k: 160, p: 12, c: 3, f: 10, t: "EO", cu: "any", g: ["eggs", "onion", "tomato"], r: "Chop 2 boiled eggs, toss with onion, tomato, salt, pepper and chaat masala." },
    { n: "Chicken tikka (100 g)", k: 180, p: 28, c: 3, f: 6, t: "MY", cu: "north", g: ["chicken", "curd", "lemon"], r: "Marinate chicken in curd, lemon and tikka spices for 30 min. Grill or air-fry 12–15 min." },
    { n: "Steamed khaman dhokla (3 pcs)", k: 180, p: 7, c: 26, f: 5, t: "", cu: "guj", g: ["besan", "curd"], r: "Whisk besan, curd, water, salt and ginger; add eno and steam 15 min. Temper with mustard seeds and curry leaves." },
    { n: "Masala sweet-corn cup", k: 160, p: 5, c: 30, f: 3, t: "HY", cu: "any", g: ["corn", "lemon"], r: "Boil sweet corn, toss with a little butter, salt, chilli powder and lemon." },
    { n: "Roasted soya nuts (30 g)", k: 140, p: 13, c: 9, f: 6, t: "S", cu: "any", g: ["soynuts"], r: "A small bowl of roasted soya nuts, lightly salted." },
  ],
  dinner: [
    { n: "2 multigrain roti + mixed dal + bhindi + salad", k: 440, p: 18, c: 64, f: 12, t: "G", cu: "north", g: ["atta", "toor", "moong", "bhindi", "cucumber"], r: "Cook mixed dal with turmeric, temper with jeera. Stir-fry bhindi with light spices. Serve with 2 rotis and salad." },
    { n: "Grilled paneer + sautéed veggies + 1 roti", k: 450, p: 26, c: 30, f: 24, t: "DG", cu: "any", g: ["paneer", "mixveg", "capsicum", "atta"], r: "Pan-grill 100 g paneer slices with salt and pepper. Sauté capsicum, beans and carrot in 1 tsp oil. Serve with 1 roti." },
    { n: "Vegetable soup + moong dal chilla (2)", k: 380, p: 18, c: 48, f: 9, t: "O", cu: "north", g: ["mixveg", "tomato", "moong", "onion"], r: "Boil chopped veg and tomato, blend lightly and season. Make 2 moong dal chillas (see breakfast)." },
    { n: "Daliya khichdi + curd", k: 400, p: 15, c: 66, f: 8, t: "GD", cu: "guj", g: ["daliya", "moong", "mixveg", "curd"], r: "Pressure-cook daliya and moong dal with veg, turmeric and salt (3 whistles). Temper with jeera. Serve with curd." },
    { n: "Grilled chicken + sautéed veggies + 1 roti", k: 450, p: 40, c: 30, f: 17, t: "MG", cu: "cont", g: ["chicken", "mixveg", "atta", "lemon"], r: "Grill 130 g chicken breast with lemon, garlic and pepper. Sauté mixed veg in 1 tsp oil. Serve with 1 roti." },
    { n: "Grilled fish (rohu / salmon) + veggies + small rice", k: 440, p: 38, c: 36, f: 14, t: "F", cu: "any", g: ["fish", "mixveg", "rice", "lemon"], r: "Rub fish with turmeric, chilli, lemon and salt; pan-grill 4 min per side. Serve with sautéed veggies and ½ cup rice." },
    { n: "Egg bhurji (3 eggs) + 2 roti", k: 450, p: 24, c: 42, f: 20, t: "EGOY", cu: "north", g: ["eggs", "onion", "tomato", "atta"], r: "Scramble 3 eggs with sautéed onion, tomato, chilli and spices. Serve with 2 rotis." },
    { n: "Tofu & vegetable curry + 1 roti", k: 420, p: 22, c: 38, f: 18, t: "SGO", cu: "any", g: ["tofu", "mixveg", "onion", "tomato", "atta"], r: "Simmer 120 g tofu cubes and veg in a light onion-tomato gravy for 8 min. Serve with 1 roti." },
    { n: "Jowar roti (2) + lauki chana dal", k: 420, p: 17, c: 66, f: 9, t: "", cu: "guj", g: ["jowar", "lauki", "chanadal"], r: "Pressure-cook soaked chana dal with diced lauki, turmeric and salt. Temper with jeera and hing. Serve with 2 jowar rotis." },
    { n: "Vegetable uttapam (2) + sambar", k: 420, p: 13, c: 66, f: 11, t: "O", cu: "south", g: ["batter", "onion", "tomato", "capsicum", "toor"], r: "Spread dosa batter thick on a tawa, top with onion, tomato and capsicum, cook both sides. Serve with a bowl of sambar." },
    { n: "Soya chunk pulao + cucumber raita", k: 450, p: 26, c: 62, f: 10, t: "SDO", cu: "north", g: ["soya", "rice", "mixveg", "curd", "cucumber"], r: "Soak soya chunks in hot water, squeeze. Cook with rice, veg and whole spices (1:2 water). Serve with cucumber raita." },
    { n: "Chicken clear soup + grilled chicken salad", k: 380, p: 38, c: 18, f: 16, t: "MO", cu: "cont", g: ["chicken", "mixveg", "cucumber", "lemon"], r: "Simmer chicken pieces with veg, garlic and pepper for a clear soup. Toss grilled chicken strips with cucumber, lettuce and lemon." },
  ],
  bedtime: [
    { n: "Warm turmeric milk (1 glass)", k: 150, p: 8, c: 12, f: 8, t: "D", cu: "any", g: ["milk", "turmeric"], r: "Warm 1 glass milk with ¼ tsp turmeric and a pinch of pepper. No sugar needed." },
    { n: "Warm soy milk with 2 dates", k: 160, p: 7, c: 24, f: 4, t: "S", cu: "any", g: ["soymilk", "dates"], r: "Warm 1 glass soy milk and have with 2 dates." },
    { n: "Banana + 2 dates", k: 150, p: 2, c: 38, f: 0, t: "H", cu: "any", g: ["banana", "dates"], r: "One small banana with 2 dates." },
    { n: "Handful of mixed nuts (20 g)", k: 120, p: 4, c: 4, f: 10, t: "N", cu: "any", g: ["mixnuts"], r: "About 20 g almonds, walnuts and pistachios (unsalted)." },
  ],
  preWorkout: [
    { n: "Banana + black coffee", k: 110, p: 1, c: 27, f: 0, t: "H", cu: "any", g: ["banana", "coffee"], r: "One banana 30–45 min before training, with a small black coffee if you like." },
    { n: "2 dates + 5 almonds", k: 110, p: 2, c: 20, f: 3, t: "N", cu: "any", g: ["dates", "almonds"], r: "Quick energy from dates; almonds keep it steady." },
    { n: "1 toast + 1 tsp peanut butter", k: 120, p: 4, c: 14, f: 5, t: "GN", cu: "any", g: ["mgbread", "pb"], r: "One slice of multigrain toast with a thin layer of peanut butter." },
    { n: "Apple + green tea", k: 90, p: 0, c: 23, f: 0, t: "", cu: "any", g: ["apple", "greentea"], r: "One apple with a cup of green tea." },
    { n: "Small bowl curd with 1 tsp honey", k: 120, p: 6, c: 14, f: 4, t: "D", cu: "any", g: ["curd"], r: "Half a cup of curd with a teaspoon of honey." },
  ],
};

// Vrat / fasting-day foods (Navratri, Ekadashi, Jain tithi)
export const FASTING_FOODS = {
  morning: [
    { n: "Fruit bowl + curd", k: 220, p: 7, c: 40, f: 4, t: "D", g: ["fruit", "curd"], r: "A bowl of seasonal fruit with ½ cup curd." },
    { n: "Rajgira (amaranth) porridge with milk", k: 260, p: 9, c: 40, f: 7, t: "D", g: ["rajgira", "milk"], r: "Cook rajgira flakes or atta in milk for 5 min; add cardamom and chopped fruit." },
    { n: "Banana + handful of dry fruits", k: 240, p: 5, c: 36, f: 9, t: "N", g: ["banana", "mixnuts"], r: "One banana with a small handful of almonds and walnuts." },
  ],
  lunch: [
    { n: "Samak rice khichdi + curd", k: 420, p: 11, c: 70, f: 10, t: "D", g: ["samak", "curd", "peanuts"], r: "Cook samak rice with roasted peanut powder, jeera, green chilli and sendha namak. Serve with curd." },
    { n: "Rajgira roti (2) + lauki sabzi + curd", k: 420, p: 13, c: 60, f: 13, t: "D", g: ["rajgira", "lauki", "curd"], r: "Knead rajgira atta with warm water, roll thick and roast. Cook lauki with jeera and sendha namak. Serve with curd." },
    { n: "Sabudana khichdi with peanuts", k: 430, p: 8, c: 68, f: 14, t: "RN", g: ["sabudana", "peanuts", "potato"], r: "Soak sabudana 4–5 h. Sauté jeera, chilli and boiled potato in 2 tsp ghee, add sabudana and crushed peanuts, cook till translucent." },
    { n: "Kuttu chilla (2) + paneer bhurji", k: 430, p: 20, c: 40, f: 20, t: "D", g: ["kuttu", "paneer"], r: "Make thin chillas from kuttu atta batter with sendha namak. Serve with paneer scrambled with tomato-free green chilli and coriander." },
  ],
  evening: [
    { n: "Roasted makhana (30 g)", k: 110, p: 3, c: 20, f: 1, t: "", g: ["makhana"], r: "Dry-roast makhana, toss with ½ tsp ghee and sendha namak." },
    { n: "Coconut water + 2 dates", k: 120, p: 1, c: 28, f: 0, t: "", g: ["cocowater", "dates"], r: "One glass coconut water and 2 dates." },
    { n: "Sweet-potato chaat", k: 160, p: 2, c: 34, f: 1, t: "R", g: ["sweetpotato", "lemon"], r: "Boil and cube sweet potato, toss with lemon, sendha namak and roasted jeera." },
    { n: "Lassi / chaas", k: 130, p: 6, c: 12, f: 6, t: "D", g: ["curd"], r: "Blend curd with water and a pinch of sendha namak and jeera." },
  ],
  dinner: [
    { n: "Samak rice pulao + cucumber raita", k: 380, p: 9, c: 64, f: 9, t: "D", g: ["samak", "curd", "cucumber"], r: "Cook samak rice with ghee, jeera and chopped lauki. Serve with cucumber raita." },
    { n: "Singhara-atta roti (2) + paneer tikka", k: 400, p: 18, c: 40, f: 18, t: "D", g: ["paneer", "rajgira"], r: "Make soft rotis from singhara atta. Grill paneer with sendha namak and pepper." },
    { n: "Fruit + nuts bowl with curd", k: 350, p: 10, c: 44, f: 15, t: "DN", g: ["fruit", "mixnuts", "curd"], r: "Mixed fruit, a handful of nuts and a bowl of curd." },
  ],
};
