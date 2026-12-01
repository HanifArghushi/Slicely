// Maps each menu item id to its photo in /public/images/menu/
// Filenames match the item ids in src/data/menu.json
export const menuImages: Record<string, string> = {
  // Classic Pizzas
  "pz_ragu": "/images/menu/pz_ragu.jpeg",
  "pz_salami_funghi": "/images/menu/pz_salami_funghi.jpeg",
  "pz_tropicana": "/images/menu/pz_tropicana.jpeg",
  "pz_mare": "/images/menu/pz_mare.jpeg",
  "pz_garlic_prawn": "/images/menu/pz_garlic_prawn.jpeg",
  "pz_inferno": "/images/menu/pz_inferno.jpeg",
  "pz_sunny_chicken": "/images/menu/pz_sunny_chicken.jpeg",
  "pz_four_cheese": "/images/menu/pz_four_cheese.jpeg",
  "pz_butcher": "/images/menu/pz_butcher.jpeg",
  "pz_build_your_own": "/images/menu/pz_build_your_own.jpeg",
  // Signature Pizzas
  "sg_garden_feast": "/images/menu/sg_garden_feast.jpeg",
  "sg_loaded": "/images/menu/sg_loaded.jpeg",
  "sg_smokehouse": "/images/menu/sg_smokehouse.jpeg",
  "sg_kebab_royale": "/images/menu/sg_kebab_royale.jpeg",
  // Veggie Pizzas
  "vg_falafel_garden": "/images/menu/vg_falafel_garden.jpeg",
  "vg_greek_isle": "/images/menu/vg_greek_isle.jpeg",
  "vg_mediterraneo": "/images/menu/vg_mediterraneo.jpeg",
  // Grill Plates
  "gp_kebab_fries": "/images/menu/gp_kebab_fries.jpeg",
  "gp_kebab_rice": "/images/menu/gp_kebab_rice.jpeg",
  "gp_kebab_yogurt": "/images/menu/gp_kebab_yogurt.jpeg",
  "gp_chicken_rice": "/images/menu/gp_chicken_rice.jpeg",
  "gp_combo": "/images/menu/gp_combo.jpeg",
  // Wraps
  "wr_kebab": "/images/menu/wr_kebab.jpeg",
  "wr_chicken": "/images/menu/wr_chicken.jpeg",
  "wr_feta": "/images/menu/wr_feta.jpeg",
  // Falafel
  "fl_pita": "/images/menu/fl_pita.jpeg",
  "fl_bowl": "/images/menu/fl_bowl.jpeg",
  // Salads
  "sl_chicken": "/images/menu/sl_chicken.jpeg",
  "sl_tuna": "/images/menu/sl_tuna.jpeg",
  "sl_shrimp": "/images/menu/sl_shrimp.jpeg",
  // Burgers
  "bg_classic": "/images/menu/bg_classic.jpeg",
  "bg_cheese": "/images/menu/bg_cheese.jpeg",
  "bg_bacon": "/images/menu/bg_bacon.jpeg",
  "bg_jalapeno": "/images/menu/bg_jalapeno.jpeg",
  "bg_chicken": "/images/menu/bg_chicken.jpeg",
  "bg_veggie": "/images/menu/bg_veggie.jpeg",
  "bg_double_stack": "/images/menu/bg_double_stack.jpeg",
  // Wings
  "wg_buffalo": "/images/menu/wg_buffalo.jpeg",
  // Sides & Sharing
  "sd_nuggets": "/images/menu/sd_nuggets.jpeg",
  "sd_sharing_platter": "/images/menu/sd_sharing_platter.jpeg",
  "sd_fries": "/images/menu/sd_fries.jpeg",
  "sd_onion_rings": "/images/menu/sd_onion_rings.jpeg",
  "sd_mozzarella_sticks": "/images/menu/sd_mozzarella_sticks.jpeg",
  // Drinks
  "dr_cola": "/images/menu/dr_cola.jpeg",
  "dr_cola_zero": "/images/menu/dr_cola_zero.jpeg",
  "dr_orange": "/images/menu/dr_orange.jpeg",
  "dr_lemon_lime": "/images/menu/dr_lemon_lime.jpeg",
  "dr_sparkling_water": "/images/menu/dr_sparkling_water.jpeg",
}

// Returns the photo path for a menu item, or null if it has none
export function getMenuItemImage(itemId: string): string | null {
  return menuImages[itemId] || null
}
