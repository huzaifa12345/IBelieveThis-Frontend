/**
 * Size guide content. Only include numeric `table` rows when measurements are verified.
 * Do not invent inch/cm charts — product pages list available sizes when applicable.
 */
export const SIZE_GUIDE = {
  title: 'Size Guide',
  description:
    'How to measure for motorcycle boots, jackets, riding gloves, and hats at IBelieveThis. Always compare with the sizes listed on each product page.',
  sections: [
    {
      h2: 'Boots',
      body: `Measure your usual US shoe size while wearing the socks you ride in. Boots should feel secure at the heel and midfoot without pinching toes. If you are between sizes, check the product page notes or Contact us before ordering. Select your size on the product page when options are shown.`,
      // table: null — no verified boot measurement chart in catalog data
    },
    {
      h2: 'Jackets',
      body: `Measure chest circumference at the fullest point and compare with the size chart or size list on the product. Allow room for a base layer or hoodie if you ride layered. Sleeve length should reach the wrist when arms are slightly bent. Unsure? Message us on Contact with your measurements.`,
    },
    {
      h2: 'Gloves',
      body: `Measure across the palm (excluding thumb) and match to the sizes listed on the product. Gloves should fit snug for control without cutting circulation. Fingers should reach the tips without excess fabric bunching at the knuckles.`,
    },
    {
      h2: 'Hats',
      body: `Measure head circumference just above the ears and eyebrows. Compare with the sizes on the product page, or note one-size listings in the description. Cowboy and rider hats should sit comfortably without pressure points.`,
    },
  ],
};
