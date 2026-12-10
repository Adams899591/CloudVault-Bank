// Pictures for the Airtime & Data screens. Leave a value as null until you have the image,
// a neat placeholder shows in the meantime.

// Network logos (square PNG with a transparent background works best).
// The keys are the network codes from your mobile_networks table, in lower case.
// Example: mtn: require("../../assets/images/networks/mtn.png"),


export const NETWORK_LOGOS = {
  mtn: require("../../assets/images/networks/mtn.png"),
  airtel: require("../../assets/images/networks/airtel.png"),
  glo: require("../../assets/images/networks/glo.png"),
  "9mobile": require("../../assets/images/networks/9mobile.png"),
};

// The picture shown (and animated) in the "Purchase successful" pop-up.
// Example: export const SUCCESS_IMAGE = require("../../assets/images/success.png");
export const SUCCESS_IMAGE =  require("../../assets/images/success.png");

// Colour of the letter badge shown while a network has no logo.
export const NETWORK_COLORS = {
  mtn: "#ffcc00",
  airtel: "#e4262c",
  glo: "#3fae49",
  "9mobile": "#0a7d3b",
};